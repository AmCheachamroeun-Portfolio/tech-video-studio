import type {
  AudioStatus,
  CaptionCue,
  ResolvedVideo,
  SceneDefinition,
  TimingSource,
  VideoConfig,
} from "../types/video";
import { fetchStaticText, getAudioDurationSec, staticFileExists } from "./audio";
import {
  inferCaptionFormat,
  offsetCues,
  paginateCues,
  parseCaptionText,
} from "./captions";
import { msToFramesCeil } from "./frames";
import { computeNarrationDuration, latestBindingEndMs } from "./narration/duration";
import { detectTimingFormat, narrationToCues, normalizeContract } from "./narration/normalize";
import { assignScenesBySegment } from "./narration/sceneMapping";
import { buildTimeline } from "./narration/timeline";
import { NarrationValidationError, type NarrationIssue, type NormalizedNarration } from "./narration/types";
import { checkAgainstMeasuredAudio, hasErrors, validateNarrationDocument } from "./narration/validate";
import {
  DEFAULT_SCENE_SECONDS,
  layoutScenes,
  secondsToFrames,
  type SceneSpan,
} from "./timing";

/** Scene manifest exported from the voice studio. See docs/NARRATION.md. */
export type SceneManifest = {
  durationSec?: number;
  timing?: TimingSource;
  scenes: { id: string; startSec: number; endSec: number }[];
};

const isManifest = (value: unknown): value is SceneManifest => {
  const v = value as SceneManifest | null;
  return (
    typeof v === "object" &&
    v !== null &&
    Array.isArray(v.scenes) &&
    v.scenes.every(
      (s) =>
        typeof s.id === "string" && Number.isFinite(s.startSec) && Number.isFinite(s.endSec),
    )
  );
};

/** A loaded narration package (config.narration.package). */
export type LoadedNarrationPackage = {
  document: NormalizedNarration;
  /** Real audio duration in ms, or null when the audio file is missing (silent preview). */
  measuredAudioMs: number | null;
  /** Audio file relative to public/. */
  audioSrc: string;
};

type ResolveInputs = {
  narration?: LoadedNarrationPackage | null;
  narrationDurationSec: number | null;
  narrationMissing: boolean;
  manifest: SceneManifest | null;
  sceneAudio: Record<string, number | null>;
  trackCues: CaptionCue[];
  sceneCues: Record<string, CaptionCue[]>;
  musicAvailable: boolean;
  soundEffectsAvailable: boolean[];
  warnings: string[];
};

/**
 * Pure part of the resolver. It has no I/O so it can be unit tested and is also used
 * synchronously when `calculateMetadata` has not run (for example inside a Player).
 */
export const buildResolvedVideo = (config: VideoConfig, input: ResolveInputs): ResolvedVideo => {
  const { fps } = config;
  const warnings = [...input.warnings];
  // Package mode: the narration contract drives scene timing, captions and the duration.
  const pkg = input.narration ?? null;
  const introMs = pkg ? Math.round((config.narration?.introSec ?? 0) * 1000) : 0;
  const narrationDoc = pkg ? assignScenesBySegment(pkg.document, config.scenes) : null;
  const timeline = pkg && narrationDoc
    ? buildTimeline(narrationDoc, { fps, introMs, audioSrc: pkg.audioSrc, audioAvailable: pkg.measuredAudioMs !== null, measuredAudioMs: pkg.measuredAudioMs })
    : undefined;
  const manifest: SceneManifest | null = timeline
    ? timeline.scenes.length > 0
      ? { timing: "actual", scenes: timeline.scenes.map((s) => ({ id: s.sceneId, startSec: s.startMs / 1000, endSec: s.endMs / 1000 })) }
      : null
    : input.manifest;
  const manifestById = new Map(manifest?.scenes.map((s) => [s.id, s]));
  const manifestSource: TimingSource = manifest?.timing ?? "actual";
  if (timeline) {
    const known = new Set(config.scenes.map((s) => s.id));
    for (const scene of timeline.scenes) {
      if (!known.has(scene.sceneId)) {
        warnings.push(`Narration scene "${scene.sceneId}" has no scene with that id in the video config; its segments stay in the scene before it.`);
      }
    }
  }

  const spans: SceneSpan[] = [];
  let cursor = 0;
  for (const scene of config.scenes) {
    const audioSec = input.sceneAudio[scene.id] ?? null;
    const manifestEntry = manifestById.get(scene.id);
    let startSec = cursor;
    let endSec: number;
    let source: TimingSource;

    if (scene.audioFile && audioSec !== null) {
      startSec = cursor;
      endSec = startSec + (scene.padStartSec ?? 0.2) + audioSec + (scene.padEndSec ?? 0.4);
      source = "actual";
    } else if (manifestEntry) {
      startSec = Math.max(manifestEntry.startSec, cursor);
      endSec = Math.max(manifestEntry.endSec, startSec + 0.1);
      source = manifestSource;
    } else if (scene.timing) {
      startSec = Math.max(scene.timing.startSec, cursor);
      endSec = Math.max(scene.timing.endSec, startSec + 0.1);
      source = scene.timing.source;
    } else {
      endSec = startSec + (scene.durationSec ?? DEFAULT_SCENE_SECONDS);
      source = "estimated";
      if (scene.audioFile) {
        warnings.push(`Scene "${scene.id}": audio file "${scene.audioFile}" not found, using estimated timing.`);
      }
    }
    spans.push({
      scene,
      startSec,
      endSec,
      source,
      audioDurationSec: audioSec ?? undefined,
    });
    cursor = endSec;
  }

  const lastEnd = spans.length > 0 ? spans[spans.length - 1].endSec : 0;
  const narrationActual = pkg ? (pkg.measuredAudioMs !== null ? pkg.measuredAudioMs / 1000 : null) : input.narrationDurationSec;
  const tailSec = config.narration?.tailSec ?? 0.6;
  let totalSec = lastEnd;
  if (timeline && pkg) {
    // Narration-driven length: audio + intro + tail + outro (+ the last animation), rounded up.
    const lastSegmentEnd = pkg.document.segments[pkg.document.segments.length - 1]?.endMs ?? 0;
    const lastPauseEnd = pkg.document.pauses[pkg.document.pauses.length - 1]?.endMs ?? 0;
    const d = computeNarrationDuration({
      fps,
      audioDurationMs: timeline.audioDurationMs,
      lastSegmentEndMs: lastSegmentEnd,
      lastPauseEndMs: lastPauseEnd,
      introMs,
      tailMs: (config.narration?.tailSec ?? 0.6) * 1000,
      outroMs: (config.narration?.outroSec ?? 0) * 1000,
      animationEndMs: latestBindingEndMs(timeline, config.narration?.events),
    });
    totalSec = Math.max(lastEnd, d.totalMs / 1000);
    if (lastEnd > d.totalMs / 1000 + 0.05) {
      warnings.push(`Scenes without narration extend the video to ${lastEnd.toFixed(2)}s (narration ends at ${(d.narrationEndMs / 1000).toFixed(2)}s).`);
    }
  } else if (narrationActual !== null) {
    totalSec = Math.max(lastEnd, narrationActual + tailSec);
    if (narrationActual > lastEnd + 0.05) {
      warnings.push(
        `Narration (${narrationActual.toFixed(2)}s) is longer than the last scene end (${lastEnd.toFixed(2)}s). The last scene is extended to cover it.`,
      );
    }
  } else if (input.manifest?.durationSec) {
    totalSec = Math.max(lastEnd, input.manifest.durationSec);
  }

  let totalFrames = timeline ? msToFramesCeil(Math.round(totalSec * 1000), fps) : secondsToFrames(totalSec, fps);
  if (config.durationInFrames) {
    // A forced length may extend the video but must never cut the narration.
    const needed = narrationActual !== null ? msToFramesCeil(Math.round((narrationActual + introMs / 1000) * 1000), fps) : 0;
    if (config.durationInFrames < needed) {
      warnings.push(`durationInFrames (${config.durationInFrames}) is shorter than the narration (${needed} frames): using ${needed} so the narration is not cut off.`);
      totalFrames = Math.max(needed, totalFrames);
    } else {
      totalFrames = config.durationInFrames;
    }
  }
  totalFrames = Math.max(totalFrames, spans.length + 1, 1);

  const scenes = layoutScenes(spans, fps, totalFrames, config.defaultTransition);

  const sceneAudioMissing = config.scenes.some((s) => s.audioFile && input.sceneAudio[s.id] == null);
  let audioStatus: AudioStatus = "silent";
  if (config.narration?.file || config.narration?.package || pkg || config.scenes.some((s) => s.audioFile)) {
    const packageMissing = Boolean(config.narration?.package) && (pkg === null || pkg.measuredAudioMs === null);
    audioStatus = input.narrationMissing || sceneAudioMissing || packageMissing || (pkg !== null && pkg.measuredAudioMs === null) ? "awaiting" : "actual";
  }

  const explicitCaptions = (config.captions?.cues?.length ?? 0) > 0 || Boolean(config.captions?.file);
  let cues: CaptionCue[] = pkg && !explicitCaptions ? narrationToCues(pkg.document, introMs) : [...input.trackCues];
  if (pkg && explicitCaptions) {
    warnings.push("captions.file / captions.cues are set, so they are used instead of the captions in the narration package.");
  }
  for (const scene of scenes) {
    const sceneCues = input.sceneCues[scene.id];
    if (sceneCues) {
      const offsetMs = (scene.startSec + (scene.padStartSec ?? 0.2)) * 1000;
      cues.push(...offsetCues(sceneCues, offsetMs, scene.id));
    }
  }
  cues.sort((a, b) => a.startMs - b.startMs);
  if (config.captions?.maxCharsPerPage) {
    cues = paginateCues(cues, config.captions.maxCharsPerPage);
  }

  return {
    scenes,
    durationInFrames: totalFrames,
    cues,
    audioStatus,
    narrationDurationSec: narrationActual ?? undefined,
    ...(timeline ? { narration: timeline } : {}),
    musicAvailable: input.musicAvailable,
    soundEffectsAvailable: input.soundEffectsAvailable,
    warnings,
  };
};

/** No-I/O fallback: estimated timing, inline caption cues only. */
export const resolveVideoSync = (config: VideoConfig): ResolvedVideo =>
  buildResolvedVideo(config, {
    narrationDurationSec: null,
    narrationMissing: Boolean(config.narration?.file),
    manifest: null,
    sceneAudio: {},
    trackCues: config.captions?.cues ?? [],
    sceneCues: {},
    musicAvailable: false,
    soundEffectsAvailable: (config.soundEffects ?? []).map(() => false),
    warnings: [],
  });

const loadCues = async (file: string, warnings: string[]): Promise<CaptionCue[]> => {
  const text = await fetchStaticText(file);
  if (text === null) {
    warnings.push(`Caption file "${file}" not found.`);
    return [];
  }
  try {
    return parseCaptionText(inferCaptionFormat(file), text);
  } catch (err) {
    warnings.push(`Caption file "${file}" could not be parsed: ${(err as Error).message}`);
    return [];
  }
};

const issueLine = (i: NarrationIssue) => `[${i.code}] ${i.path}: ${i.message}`;

/**
 * Loads `<package>/timing.json` (the narration contract written by `npm run narration:import`),
 * validates it and measures the audio. A missing package is a warning (silent preview with
 * estimated timing, like missing audio); a package that exists but is invalid throws, because
 * silently wrong synchronisation is worse than a visible error.
 */
const loadNarrationPackage = async (folder: string, warnings: string[]): Promise<LoadedNarrationPackage | null> => {
  const base = folder.replace(/\/+$/, "");
  const text = await fetchStaticText(`${base}/timing.json`);
  if (text === null) {
    warnings.push(`Narration package "${base}" not found (no timing.json): awaiting audio. Import one with: npm run narration:import -- <folder-or-zip>`);
    return null;
  }
  let json: unknown;
  try {
    json = JSON.parse(text);
  } catch (e) {
    throw new NarrationValidationError(`${base}/timing.json`, [{ severity: "error", code: "invalid-json", path: "timing.json", message: (e as Error).message }]);
  }
  if (detectTimingFormat(json) !== "contract") {
    throw new NarrationValidationError(`${base}/timing.json`, [
      { severity: "error", code: "not-a-narration-contract", path: "timing.json", message: 'No "schemaVersion". Run `npm run narration:import` on the package to convert it to the narration contract.' },
    ]);
  }
  const validated = validateNarrationDocument(json);
  if (!validated.document) {
    throw new NarrationValidationError(`${base}/timing.json`, validated.issues);
  }
  const narration = normalizeContract(validated).narration as NormalizedNarration;
  const audioSrc = `${base}/${validated.document.audio.file}`;
  let measuredAudioMs: number | null = null;
  const seconds = await getAudioDurationSec(audioSrc);
  if (seconds === null) {
    warnings.push(`Narration audio "${audioSrc}" not found or unreadable: awaiting audio. The video is a silent preview with the timing of timing.json.`);
  } else {
    measuredAudioMs = Math.round(seconds * 1000);
    const issues = checkAgainstMeasuredAudio(validated.document, measuredAudioMs);
    if (hasErrors(issues)) {
      throw new NarrationValidationError(`${base}/timing.json`, issues);
    }
    warnings.push(...issues.map((i) => `Narration package: ${issueLine(i)}`));
  }
  warnings.push(...narration.warnings.map((i) => `Narration package: ${issueLine(i)}`));
  if (narration.audio.metadata?.synthetic) {
    warnings.push("Narration package audio is marked SYNTHETIC (test tones): not real narration.");
  }
  return { document: narration, measuredAudioMs, audioSrc };
};

/**
 * Reads the audio, manifest and caption files referenced by the config, measures real
 * durations and resolves every scene to frames. Used from `calculateMetadata`.
 */
export const resolveVideo = async (config: VideoConfig): Promise<ResolvedVideo> => {
  const warnings: string[] = [];

  let narrationDurationSec: number | null = null;
  let narrationMissing = false;
  let narrationPackage: LoadedNarrationPackage | null = null;
  if (config.narration?.package) {
    if (config.narration.file || config.narration.manifestFile) {
      warnings.push("narration.package is set, so narration.file and narration.manifestFile are ignored.");
    }
    narrationPackage = await loadNarrationPackage(config.narration.package, warnings);
    narrationMissing = narrationPackage === null || narrationPackage.measuredAudioMs === null;
  } else if (config.narration?.file) {
    narrationDurationSec = await getAudioDurationSec(config.narration.file);
    narrationMissing = narrationDurationSec === null;
    if (narrationMissing) {
      warnings.push(
        `Narration "${config.narration.file}" not found: awaiting audio. The video is a silent preview with estimated timing.`,
      );
    }
  }

  let manifest: SceneManifest | null = null;
  if (!config.narration?.package && config.narration?.manifestFile) {
    if (await staticFileExists(config.narration.manifestFile)) {
      const text = await fetchStaticText(config.narration.manifestFile);
      try {
        const parsed: unknown = text ? JSON.parse(text) : null;
        if (isManifest(parsed)) {
          manifest = parsed;
        } else {
          warnings.push(`Manifest "${config.narration.manifestFile}" has an unexpected shape.`);
        }
      } catch (err) {
        warnings.push(`Manifest "${config.narration.manifestFile}" is not valid JSON: ${(err as Error).message}`);
      }
    }
  }

  const sceneAudio: Record<string, number | null> = {};
  const sceneCues: Record<string, CaptionCue[]> = {};
  await Promise.all(
    config.scenes.map(async (scene: SceneDefinition) => {
      if (scene.audioFile) {
        sceneAudio[scene.id] = await getAudioDurationSec(scene.audioFile);
      }
      if (scene.captionsFile) {
        sceneCues[scene.id] = await loadCues(scene.captionsFile, warnings);
      }
    }),
  );

  let trackCues: CaptionCue[] = config.captions?.cues ?? [];
  if (config.captions?.file) {
    trackCues = [...trackCues, ...(await loadCues(config.captions.file, warnings))];
  }

  let musicAvailable = false;
  if (config.music) {
    musicAvailable = await staticFileExists(config.music.file);
    if (!musicAvailable) {
      warnings.push(`Background music "${config.music.file}" not found: skipped.`);
    }
  }
  const soundEffectsAvailable = await Promise.all(
    (config.soundEffects ?? []).map(async (fx) => {
      const ok = await staticFileExists(fx.file);
      if (!ok) {
        warnings.push(`Sound effect "${fx.file}" not found: skipped.`);
      }
      return ok;
    }),
  );

  return buildResolvedVideo(config, {
    narration: narrationPackage,
    narrationDurationSec,
    narrationMissing,
    manifest,
    sceneAudio,
    trackCues,
    sceneCues,
    musicAvailable,
    soundEffectsAvailable,
    warnings,
  });
};
