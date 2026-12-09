import type { CaptionCue } from "../../types/video";
import { parseSrtCues, parseTimingJson, parseVttCues } from "../captions";
import { detectLanguage } from "../text";
import {
  NARRATION_SCHEMA_VERSION,
  type NarrationDocument,
  type NarrationIssue,
  type NarrationLanguage,
  type NarrationSegment,
  type NormalizedNarration,
} from "./types";
import { hasErrors, validateNarrationDocument, type ValidationResult } from "./validate";

export type TimingFormat = "contract" | "legacy-manifest" | "legacy-caption-json" | "unknown";

/**
 * Tells the timing files apart:
 *  - contract:            { "schemaVersion": "1.0.0", ... }            (this project's narration contract)
 *  - legacy-manifest:     { "scenes": [{ "id", "startSec", "endSec" }] } (scenes.json, docs/NARRATION.md)
 *  - legacy-caption-json: [ { text, startMs, endMs } ] or { "cues": [...] }
 */
export const detectTimingFormat = (json: unknown): TimingFormat => {
  if (typeof json === "object" && json !== null && !Array.isArray(json)) {
    const obj = json as Record<string, unknown>;
    if ("schemaVersion" in obj) {
      return "contract";
    }
    if (Array.isArray(obj.scenes) && obj.scenes.every((s) => typeof s === "object" && s !== null && "startSec" in s)) {
      return "legacy-manifest";
    }
    if (Array.isArray(obj.cues)) {
      return "legacy-caption-json";
    }
    return "unknown";
  }
  return Array.isArray(json) ? "legacy-caption-json" : "unknown";
};

export type NormalizeResult = {
  narration: NormalizedNarration | null;
  issues: NarrationIssue[];
};

/** A validated contract document becomes the studio's normalised narration (nothing is changed). */
export const normalizeContract = (result: ValidationResult): NormalizeResult => {
  if (!result.document) {
    return { narration: null, issues: result.issues };
  }
  const doc: NarrationDocument = result.document;
  return {
    narration: {
      schemaVersion: doc.schemaVersion,
      projectId: doc.projectId,
      title: doc.title,
      language: doc.language,
      audio: { file: doc.audio.file, durationMs: doc.audio.durationMs, ...(doc.audio.metadata ? { metadata: doc.audio.metadata } : {}) },
      segments: doc.segments,
      pauses: doc.pauses ?? [],
      source: "contract",
      warnings: result.issues.filter((i) => i.severity === "warning"),
    },
    issues: result.issues,
  };
};

const SEGMENT_ID_RE = /^[A-Za-z0-9][A-Za-z0-9_-]{0,63}$/;

export type CaptionOnlyOptions = {
  projectId: string;
  title?: string;
  language?: NarrationLanguage;
  source: "srt" | "vtt" | "legacy-caption-json";
  /** Package-relative audio path when an audio file exists next to the captions. */
  audioFile?: string | null;
  /** Measured audio duration. Without audio the duration is the end of the last caption. */
  audioDurationMs?: number | null;
};

/**
 * Builds a narration from caption cues alone (SRT, VTT or legacy caption JSON). Only what the
 * file really contains is kept: no scene ids, and word timing only if a legacy JSON cue had a
 * complete, valid set of word timestamps. Nothing is invented.
 */
export const narrationFromCues = (cues: CaptionCue[], options: CaptionOnlyOptions): NormalizeResult => {
  const extra: NarrationIssue[] = [];
  const used = new Set<string>();
  const segments: NarrationSegment[] = cues.map((cue, i) => {
    let id = cue.id;
    if (!SEGMENT_ID_RE.test(id) || used.has(id) || /^cue-\d+$/.test(id)) {
      id = String(i + 1).padStart(3, "0");
    }
    used.add(id);
    return {
      id,
      startMs: cue.startMs,
      endMs: cue.endMs,
      text: cue.text,
      ...(cue.words && cue.words.length > 0 ? { words: cue.words.map((w) => ({ text: w.text, startMs: w.startMs, endMs: w.endMs })) } : {}),
    };
  });
  if (segments.length === 0) {
    return { narration: null, issues: [{ severity: "error", code: "no-captions", path: "$", message: "The caption file contains no usable cues." }] };
  }
  const lastEnd = segments[segments.length - 1].endMs;
  const durationMs = options.audioDurationMs ?? lastEnd;
  const doc = {
    schemaVersion: NARRATION_SCHEMA_VERSION,
    projectId: options.projectId,
    title: options.title ?? options.projectId,
    language: options.language ?? detectLanguage(segments.map((s) => s.text).join(" ")),
    audio: { file: options.audioFile ?? "narration.wav", durationMs },
    segments,
  };
  const result = validateNarrationDocument(doc);
  const issues = [...extra, ...result.issues];
  if (!result.document || hasErrors(issues)) {
    return { narration: null, issues };
  }
  const normalized = normalizeContract(result).narration as NormalizedNarration;
  normalized.source = options.source;
  normalized.audio.file = options.audioFile ?? null;
  normalized.warnings = issues.filter((i) => i.severity === "warning");
  return { narration: normalized, issues };
};

/** Cues from SRT / VTT text. */
export const cuesFromCaptionText = (format: "srt" | "vtt", text: string): CaptionCue[] =>
  format === "srt" ? parseSrtCues(text) : parseVttCues(text);

/**
 * Legacy caption JSON. Word timestamps that fail the "every word valid" rule are dropped by the
 * legacy parser; this reports how many cues lost theirs instead of hiding it.
 */
export const cuesFromLegacyJson = (json: unknown): { cues: CaptionCue[]; issues: NarrationIssue[] } => {
  const cues = parseTimingJson(json);
  const list = Array.isArray(json) ? json : ((json as { cues?: unknown[] }).cues ?? []);
  const declared = list.filter((c) => typeof c === "object" && c !== null && Array.isArray((c as { words?: unknown }).words)).length;
  const kept = cues.filter((c) => c.words && c.words.length > 0).length;
  const issues: NarrationIssue[] = [];
  if (declared > kept) {
    issues.push({ severity: "warning", code: "legacy-words-dropped", path: "$", message: `${declared - kept} caption(s) had word timestamps that were incomplete or out of order, so their word timing was dropped.` });
  }
  return { cues, issues };
};

type LegacyManifest = { scenes: { id: string; startSec: number; endSec: number }[] };

/**
 * A legacy scenes.json does know the scenes, so segments that START inside a scene span get that
 * sceneId. Segments outside every span stay without one and are reported.
 */
export const assignScenesFromManifest = (narration: NormalizedNarration, manifest: LegacyManifest): NarrationIssue[] => {
  const issues: NarrationIssue[] = [];
  const spans = manifest.scenes.map((s) => ({ id: s.id, startMs: Math.round(s.startSec * 1000), endMs: Math.round(s.endSec * 1000) }));
  narration.segments.forEach((seg, i) => {
    const hit = spans.find((s) => seg.startMs >= s.startMs && seg.startMs < s.endMs);
    if (hit && SEGMENT_ID_RE.test(hit.id)) {
      seg.sceneId = hit.id;
    } else {
      issues.push({ severity: "warning", code: "segment-without-scene", path: `segments[${i}]`, message: "Starts outside every scene in scenes.json, so it has no sceneId." });
    }
  });
  return issues;
};

const collapse = (text: string): string => text.replace(/\s*\n\s*/g, " ").trim();

/**
 * Segments to caption cues on the video timeline (`introMs` shifts everything). One cue per
 * segment, gaps stay gaps, and word timing is carried only when it describes the caption text.
 */
export const narrationToCues = (narration: Pick<NormalizedNarration, "segments">, introMs = 0): CaptionCue[] =>
  narration.segments.map((seg) => {
    const wordsMatch = seg.words !== undefined && (seg.captionText === undefined || seg.captionText === seg.text);
    return {
      id: seg.id,
      text: collapse(seg.captionText ?? seg.text),
      startMs: seg.startMs + introMs,
      endMs: seg.endMs + introMs,
      timing: "actual" as const,
      ...(wordsMatch && seg.words ? { words: seg.words.map((w) => ({ text: w.text, startMs: w.startMs + introMs, endMs: w.endMs + introMs })) } : {}),
    };
  });

/** The canonical contract document for a normalised narration (used when an import converts a legacy package). */
export const narrationToDocument = (narration: NormalizedNarration, audioFile: string, generator: { name: string; version?: string }): NarrationDocument => ({
  schemaVersion: NARRATION_SCHEMA_VERSION,
  projectId: narration.projectId,
  title: narration.title,
  language: narration.language,
  audio: { file: audioFile, durationMs: narration.audio.durationMs, ...(narration.audio.metadata ? { metadata: narration.audio.metadata } : {}) },
  segments: narration.segments,
  ...(narration.pauses.length > 0 ? { pauses: narration.pauses } : {}),
  generator,
  extensions: { importedFrom: narration.source },
});
