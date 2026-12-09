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

type ResolveInputs = {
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
  const manifestById = new Map(input.manifest?.scenes.map((s) => [s.id, s]));
  const manifestSource: TimingSource = input.manifest?.timing ?? "actual";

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
  const narrationActual = input.narrationDurationSec;
  const tailSec = config.narration?.tailSec ?? 0.6;
  let totalSec = lastEnd;
  if (narrationActual !== null) {
    totalSec = Math.max(lastEnd, narrationActual + tailSec);
    if (narrationActual > lastEnd + 0.05) {
      warnings.push(
        `Narration (${narrationActual.toFixed(2)}s) is longer than the last scene end (${lastEnd.toFixed(2)}s). The last scene is extended to cover it.`,
      );
    }
  } else if (input.manifest?.durationSec) {
    totalSec = Math.max(lastEnd, input.manifest.durationSec);
  }

  let totalFrames = secondsToFrames(totalSec, fps);
  if (config.durationInFrames) {
    totalFrames = config.durationInFrames;
  }
  totalFrames = Math.max(totalFrames, spans.length + 1, 1);

  const scenes = layoutScenes(spans, fps, totalFrames, config.defaultTransition);

  const sceneAudioMissing = config.scenes.some((s) => s.audioFile && input.sceneAudio[s.id] == null);
  let audioStatus: AudioStatus = "silent";
  if (config.narration?.file || config.scenes.some((s) => s.audioFile)) {
    audioStatus = input.narrationMissing || sceneAudioMissing ? "awaiting" : "actual";
  }

  let cues: CaptionCue[] = [...input.trackCues];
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

/**
 * Reads the audio, manifest and caption files referenced by the config, measures real
 * durations and resolves every scene to frames. Used from `calculateMetadata`.
 */
export const resolveVideo = async (config: VideoConfig): Promise<ResolvedVideo> => {
  const warnings: string[] = [];

  let narrationDurationSec: number | null = null;
  let narrationMissing = false;
  if (config.narration?.file) {
    narrationDurationSec = await getAudioDurationSec(config.narration.file);
    narrationMissing = narrationDurationSec === null;
    if (narrationMissing) {
      warnings.push(
        `Narration "${config.narration.file}" not found: awaiting audio. The video is a silent preview with estimated timing.`,
      );
    }
  }

  let manifest: SceneManifest | null = null;
  if (config.narration?.manifestFile) {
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
