import type { CaptionCue } from "../../types/video";
import {
  assignScenesFromManifest,
  cuesFromCaptionText,
  cuesFromLegacyJson,
  detectTimingFormat,
  narrationFromCues,
  normalizeContract,
} from "./normalize";
import type { NarrationIssue, NarrationSegment, NormalizedNarration } from "./types";
import { audioExtension, checkAgainstMeasuredAudio, hasErrors, unsafePathReason, validateNarrationDocument } from "./validate";

/** Package files by package-relative path ("timing.json", "segments/001-hook.wav"). */
export type PackageFiles = Map<string, Uint8Array>;

export type PackageImportOptions = {
  /** Used for legacy or caption-only packages, which carry no project id. */
  fallbackProjectId?: string;
  /** Measures an audio file in ms; return null when it cannot be decoded. */
  measureAudioMs?: (path: string, bytes: Uint8Array) => Promise<number | null>;
  /** Per-file size limit. Default 2 GiB. */
  maxFileBytes?: number;
  /** Hex SHA-256 of a file. When given, `audio.metadata.sha256` is verified against the audio file. */
  sha256?: (bytes: Uint8Array) => string;
};

export type ChecksumStatus = "verified" | "not-provided" | "not-checked";

export type PackageReport = {
  ok: boolean;
  narration: NormalizedNarration | null;
  issues: NarrationIssue[];
  /** Package-relative files that belong to the package (what an import copies). */
  files: string[];
  audioFile: string | null;
  measuredAudioMs: number | null;
  /** Finder metadata (__MACOSX, .DS_Store, ._*) that was left out. It never reaches the destination. */
  ignoredMetadata: string[];
  /** Audio checksum result. A mismatch is an error, so it never appears on an accepted package. */
  checksum: ChecksumStatus;
};

/** Archive metadata that macOS adds and that is never part of a narration package. */
export const isMacMetadata = (name: string): boolean => {
  const parts = name.split("/");
  const base = parts[parts.length - 1];
  return parts.includes("__MACOSX") || base === ".DS_Store" || base.startsWith("._");
};

/** Files that may sit in the package root. Anything else is reported and left out of the copy. */
const ROOT_FILES = new Set(["timing.json", "captions.srt", "captions.vtt", "script.txt", "scenes.json"]);
const SUBTITLE_TOLERANCE_MS = 100;

const decodeText = (bytes: Uint8Array, name: string, issues: NarrationIssue[]): string | null => {
  try {
    const text = new TextDecoder("utf-8", { fatal: true }).decode(bytes);
    return text.charCodeAt(0) === 0xfeff ? text.slice(1) : text;
  } catch {
    issues.push({ severity: "error", code: "invalid-encoding", path: name, message: "The file is not valid UTF-8 text." });
    return null;
  }
};

/** Removes one shared top-level folder ("narration-package/…"), as zip tools usually add. */
export const stripSharedRoot = (files: PackageFiles): PackageFiles => {
  const names = [...files.keys()];
  if (names.length === 0 || names.some((n) => !n.includes("/"))) {
    return files;
  }
  const root = names[0].split("/")[0];
  if (!names.every((n) => n.startsWith(`${root}/`))) {
    return files;
  }
  return new Map(names.map((n) => [n.slice(root.length + 1), files.get(n) as Uint8Array]));
};

const normText = (t: string): string => t.replace(/\s+/g, " ").trim();

/** SRT / VTT against the canonical segments. Only warnings: the JSON file is the source of truth. */
export const compareSubtitles = (segments: NarrationSegment[], cues: CaptionCue[], label: string): NarrationIssue[] => {
  const issues: NarrationIssue[] = [];
  const warn = (code: string, message: string, path = label) => issues.push({ severity: "warning", code, path, message });
  if (cues.length === segments.length) {
    cues.forEach((cue, i) => {
      const seg = segments[i];
      if (Math.abs(cue.startMs - seg.startMs) > SUBTITLE_TOLERANCE_MS || Math.abs(cue.endMs - seg.endMs) > SUBTITLE_TOLERANCE_MS) {
        warn("subtitle-timing-mismatch", `Cue ${i + 1} is ${cue.startMs}-${cue.endMs} ms but segment "${seg.id}" is ${seg.startMs}-${seg.endMs} ms.`, `${label}#${i + 1}`);
      }
      if (normText(cue.text) !== normText(seg.captionText ?? seg.text)) {
        warn("subtitle-text-mismatch", `Cue ${i + 1} text differs from segment "${seg.id}".`, `${label}#${i + 1}`);
      }
    });
  } else {
    warn("subtitle-count-mismatch", `${cues.length} cues but ${segments.length} segments (captions may be paginated). Checking that every cue lies inside a segment.`);
    cues.forEach((cue, i) => {
      const inside = segments.some((s) => cue.startMs >= s.startMs - SUBTITLE_TOLERANCE_MS && cue.endMs <= s.endMs + SUBTITLE_TOLERANCE_MS);
      if (!inside) {
        warn("subtitle-outside-segment", `Cue ${i + 1} (${cue.startMs}-${cue.endMs} ms) is not inside any segment.`, `${label}#${i + 1}`);
      }
    });
  }
  return issues;
};

/**
 * Validates and normalises a narration package held as virtual files (a folder or an extracted
 * ZIP). Pure and deterministic; the caller reads the folder or archive and writes the result.
 *
 * Required: an audio file and a timing source. timing.json is the canonical timing source; when
 * it is absent, captions.srt or captions.vtt provide phrase-level timing and nothing else.
 */
export const packageContents = (input: PackageFiles): PackageFiles =>
  stripSharedRoot(new Map([...input].filter(([name]) => !isMacMetadata(name))));

export const importNarrationPackage = async (input: PackageFiles, options: PackageImportOptions = {}): Promise<PackageReport> => {
  const issues: NarrationIssue[] = [];
  const err = (code: string, path: string, message: string) => issues.push({ severity: "error", code, path, message });
  const warn = (code: string, path: string, message: string) => issues.push({ severity: "warning", code, path, message });
  const ignoredMetadata = [...input.keys()].filter(isMacMetadata).sort();
  let checksum: ChecksumStatus = "not-provided";
  const rejected = (audio: string | null, measured: number | null): PackageReport => ({
    ok: false,
    narration: null,
    issues,
    files: [],
    audioFile: audio,
    measuredAudioMs: measured,
    ignoredMetadata,
    checksum,
  });
  const fail = (): PackageReport => rejected(null, null);
  const maxBytes = options.maxFileBytes ?? 2 * 1024 ** 3;

  // Safety checks cover every entry, metadata included: filtering must never hide a hostile path.
  for (const [name, bytes] of input) {
    const reason = unsafePathReason(name);
    if (reason) {
      err("invalid-file-reference", name, `The package path ${reason}.`);
    }
    if (bytes.length > maxBytes) {
      err("file-too-large", name, `${bytes.length} bytes exceeds the limit of ${maxBytes}.`);
    }
  }
  if (hasErrors(issues)) {
    return fail();
  }
  const files = packageContents(input);
  for (const name of files.keys()) {
    const reason = unsafePathReason(name);
    if (reason) {
      err("invalid-file-reference", name, `The package path ${reason}.`);
    }
  }
  if (hasErrors(issues)) {
    return fail();
  }

  const text = (name: string): string | null => {
    const bytes = files.get(name);
    return bytes ? decodeText(bytes, name, issues) : null;
  };

  // --- find the audio file
  let timingJson: unknown = null;
  const timingText = text("timing.json");
  if (timingText !== null) {
    try {
      timingJson = JSON.parse(timingText);
    } catch (e) {
      err("invalid-json", "timing.json", `Not valid JSON: ${(e as Error).message}`);
    }
  }
  if (hasErrors(issues)) {
    return fail();
  }
  const format = timingJson === null ? null : detectTimingFormat(timingJson);
  if (format === "unknown") {
    err("unknown-timing-format", "timing.json", 'Not a narration contract (no "schemaVersion"), a scenes.json manifest, or a caption list.');
    return fail();
  }

  let audioFile: string | null = null;
  if (format === "contract") {
    const declared = (timingJson as { audio?: { file?: unknown } }).audio?.file;
    audioFile = typeof declared === "string" && unsafePathReason(declared) === null ? declared : null;
  } else {
    audioFile = ["narration.wav", "narration.mp3"].find((n) => files.has(n)) ?? null;
  }
  if (audioFile !== null && !files.has(audioFile)) {
    err("missing-audio-file", audioFile, "The audio file named in the package does not exist.");
    audioFile = null;
  }
  if (audioFile === null && !hasErrors(issues)) {
    err("missing-required-file", "narration.wav", "The package has no audio file (narration.wav or narration.mp3).");
  }

  // --- measure the audio
  let measuredAudioMs: number | null = null;
  if (audioFile !== null && options.measureAudioMs) {
    measuredAudioMs = await options.measureAudioMs(audioFile, files.get(audioFile) as Uint8Array);
    if (measuredAudioMs === null) {
      err("audio-unreadable", audioFile, "The audio file could not be decoded, so its duration cannot be verified.");
    }
  }

  // --- subtitles present in the package
  const srtText = text("captions.srt");
  const vttText = text("captions.vtt");
  const parseSub = (name: string, body: string | null, kind: "srt" | "vtt"): CaptionCue[] | null => {
    if (body === null) {
      return null;
    }
    try {
      return cuesFromCaptionText(kind, body);
    } catch (e) {
      warn("subtitle-unparsable", name, `Could not be parsed: ${(e as Error).message}`);
      return null;
    }
  };
  const srtCues = parseSub("captions.srt", srtText, "srt");
  const vttCues = parseSub("captions.vtt", vttText, "vtt");

  // --- timing source
  const fallbackId = options.fallbackProjectId ?? "narration";
  let narration: NormalizedNarration | null = null;
  const captionOnlyOptions = (source: "srt" | "vtt" | "legacy-caption-json") => ({
    projectId: fallbackId,
    source,
    audioFile,
    audioDurationMs: measuredAudioMs,
  });

  if (format === "contract") {
    const result = validateNarrationDocument(timingJson);
    issues.push(...result.issues);
    if (result.document && measuredAudioMs !== null) {
      issues.push(...checkAgainstMeasuredAudio(result.document, measuredAudioMs));
    }
    narration = normalizeContract(result).narration;
    if (narration && audioExtension(narration.audio.file ?? "") === null) {
      err("unsupported-audio-format", "audio.file", "Only .wav and .mp3 audio is supported.");
    }
  } else if (format === "legacy-caption-json") {
    const legacy = cuesFromLegacyJson(timingJson);
    issues.push(...legacy.issues);
    const result = narrationFromCues(legacy.cues, captionOnlyOptions("legacy-caption-json"));
    issues.push(...result.issues);
    narration = result.narration;
    warn("legacy-format", "timing.json", "Legacy caption JSON (no schemaVersion). Scene ids are missing; export the narration contract for scene synchronisation.");
  } else {
    const cues = srtCues ?? vttCues;
    if (!cues) {
      err("missing-required-file", "timing.json", "The package has no timing.json and no readable captions.srt / captions.vtt.");
    } else {
      const source = srtCues ? "srt" : "vtt";
      const result = narrationFromCues(cues, captionOnlyOptions(source));
      issues.push(...result.issues);
      narration = result.narration;
      if (format === "legacy-manifest" && narration) {
        issues.push(...assignScenesFromManifest(narration, timingJson as { scenes: { id: string; startSec: number; endSec: number }[] }));
        warn("legacy-format", "timing.json", "Legacy scenes.json manifest: scene ids were assigned from the scene spans.");
      } else if (narration) {
        warn("captions-only", source === "srt" ? "captions.srt" : "captions.vtt", "No timing.json: only caption timing is available. There are no scene ids and no word timing.");
      }
    }
  }
  // --- audio checksum (only when the package declares one)
  const declaredHash = narration?.audio.metadata?.sha256;
  if (declaredHash && audioFile !== null) {
    if (!options.sha256) {
      checksum = "not-checked";
    } else if (options.sha256(files.get(audioFile) as Uint8Array).toLowerCase() === declaredHash.toLowerCase()) {
      checksum = "verified";
    } else {
      err("audio-checksum-mismatch", "audio.metadata.sha256", `${audioFile} does not match the SHA-256 in timing.json: the audio was changed or damaged after export.`);
    }
  }
  if (!narration || hasErrors(issues)) {
    return rejected(audioFile, measuredAudioMs);
  }

  // --- subtitle consistency (JSON is canonical when present)
  if (format === "contract") {
    if (srtCues) {
      issues.push(...compareSubtitles(narration.segments, srtCues, "captions.srt"));
    }
    if (vttCues) {
      issues.push(...compareSubtitles(narration.segments, vttCues, "captions.vtt"));
    }
  }
  if (srtCues && vttCues && srtCues.length !== vttCues.length) {
    warn("subtitle-count-mismatch", "captions.vtt", `captions.srt has ${srtCues.length} cues but captions.vtt has ${vttCues.length}.`);
  }

  // --- segment audio
  const referenced = new Set<string>();
  narration.segments.forEach((seg, i) => {
    if (seg.audioFile) {
      if (files.has(seg.audioFile)) {
        referenced.add(seg.audioFile);
      } else {
        err("missing-audio-file", `segments[${i}].audioFile`, `"${seg.audioFile}" does not exist in the package.`);
      }
    }
  });
  for (const name of files.keys()) {
    if (name.startsWith("segments/")) {
      if (!referenced.has(name) && audioExtension(name) !== null) {
        warn("unreferenced-segment-audio", name, "No segment refers to this file, so it is not imported.");
      }
    } else if (name !== audioFile && !ROOT_FILES.has(name)) {
      warn("unexpected-file", name, "Not part of the narration package format; it is not imported.");
    }
  }
  if (hasErrors(issues)) {
    return rejected(audioFile, measuredAudioMs);
  }

  const keep = new Set<string>([...referenced]);
  if (audioFile) {
    keep.add(audioFile);
  }
  for (const name of ROOT_FILES) {
    if (files.has(name)) {
      keep.add(name);
    }
  }
  narration.warnings = issues.filter((i) => i.severity === "warning");
  return { ok: true, narration, issues, files: [...keep].sort(), audioFile, measuredAudioMs, ignoredMetadata, checksum };
};
