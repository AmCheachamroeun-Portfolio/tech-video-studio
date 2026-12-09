/**
 * Narration contract v1 (see docs/NARRATION_FORMAT.md and schemas/narration.schema.json).
 * The Voice Cloning Studio exports this; Tech Video Studio imports it. The two projects share
 * nothing but this file format.
 */

export const NARRATION_SCHEMA_VERSION = "1.0.0";
/** Readers accept every 1.x document. A different major version is rejected. */
export const SUPPORTED_SCHEMA_MAJOR = 1;

export type NarrationLanguage = "km" | "en" | "mixed";

export type NarrationWord = { text: string; startMs: number; endMs: number };

/** How a term should be spoken, for reviewers and future tooling. Never used for timing. */
export type PronunciationHint = { term: string; spoken: string; ipa?: string };

export type NarrationSegment = {
  /** Unique within the document: letters, digits, "_" and "-". */
  id: string;
  /** Scene this segment belongs to. Segments of one scene must be consecutive. */
  sceneId?: string;
  /** Integer milliseconds on the audio timeline. */
  startMs: number;
  endMs: number;
  /** What is spoken. */
  text: string;
  /** What is shown as a caption, when it should differ from the spoken text. */
  captionText?: string;
  /** Optional per-segment audio file (relative path, .wav or .mp3). */
  audioFile?: string;
  /** Real word timestamps. Absent unless the exporter measured them. */
  words?: NarrationWord[];
  pronunciation?: PronunciationHint[];
};

/** A deliberate silence in the narration audio. It documents intent; the audio already contains it. */
export type NarrationPause = {
  startMs: number;
  endMs: number;
  reason?: string;
  afterSegmentId?: string;
};

export type NarrationAudioMetadata = {
  format?: "wav" | "mp3";
  sampleRateHz?: number;
  channels?: number;
  bitDepth?: number;
  bitrateKbps?: number;
  sha256?: string;
  /** True for generated test tones. Such audio is never presented as real narration. */
  synthetic?: boolean;
  generator?: string;
};

export type NarrationAudio = {
  /** Relative path inside the package, ending in .wav or .mp3. */
  file: string;
  /** Duration of the audio file in integer milliseconds. */
  durationMs: number;
  metadata?: NarrationAudioMetadata;
};

export type NarrationDocument = {
  schemaVersion: string;
  projectId: string;
  title: string;
  language: NarrationLanguage;
  audio: NarrationAudio;
  segments: NarrationSegment[];
  pauses?: NarrationPause[];
  generator?: { name: string; version?: string };
  /** Free-form data namespaced by the producer. Readers ignore it. */
  extensions?: Record<string, unknown>;
};

export type IssueSeverity = "error" | "warning";

export type NarrationIssue = {
  severity: IssueSeverity;
  /** Stable machine-readable code, e.g. "segment-overlap". */
  code: string;
  /** JSON-path-like location, e.g. "segments[2].endMs". */
  path: string;
  message: string;
};

/** Where a normalised narration came from. */
export type NarrationSource = "contract" | "legacy-caption-json" | "srt" | "vtt";

/**
 * What the rest of the studio works with. Always milliseconds, always validated.
 * `audio.file` is null when only captions were supplied (no audio): such a narration has
 * no scene ids and no word timing, and its duration is the end of the last caption.
 */
export type NormalizedNarration = {
  schemaVersion: string;
  projectId: string;
  title: string;
  language: NarrationLanguage;
  audio: { file: string | null; durationMs: number; metadata?: NarrationAudioMetadata };
  segments: NarrationSegment[];
  pauses: NarrationPause[];
  source: NarrationSource;
  warnings: NarrationIssue[];
};

export class NarrationValidationError extends Error {
  readonly issues: NarrationIssue[];
  constructor(context: string, issues: NarrationIssue[]) {
    const errors = issues.filter((i) => i.severity === "error");
    super(formatIssues(`${context}: ${errors.length} problem${errors.length === 1 ? "" : "s"}`, errors));
    this.name = "NarrationValidationError";
    this.issues = issues;
  }
}

export const formatIssues = (heading: string, issues: NarrationIssue[]): string =>
  [heading, ...issues.map((i) => `  - [${i.code}] ${i.path}: ${i.message}`)].join("\n");
