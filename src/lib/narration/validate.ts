import {
  NARRATION_SCHEMA_VERSION,
  SUPPORTED_SCHEMA_MAJOR,
  type NarrationDocument,
  type NarrationIssue,
} from "./types";

/** 24 hours in ms: anything larger is almost certainly a unit mistake (seconds written as ms, or the reverse). */
export const MAX_MS = 24 * 60 * 60 * 1000;

/** Declared vs measured audio duration: a warning above 40 ms, an error above 250 ms. */
export const DURATION_WARN_MS = 40;
export const DURATION_ERROR_MS = 250;

const ID_RE = /^[A-Za-z0-9][A-Za-z0-9_-]{0,63}$/;
const PROJECT_RE = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const VERSION_RE = /^(\d+)\.(\d+)\.(\d+)$/;
const SHA256_RE = /^[0-9a-f]{64}$/i;
const LANGUAGES = ["km", "en", "mixed"];

export type ValidateOptions = {
  /** Allowed overlap between consecutive segments, in ms. Default 0 (strict). */
  overlapToleranceMs?: number;
};

export type ValidationResult = {
  /** The validated document, or null when there is at least one error. */
  document: NarrationDocument | null;
  issues: NarrationIssue[];
};

/** Why a package-relative path is not allowed, or null when it is safe. */
export const unsafePathReason = (p: unknown): string | null => {
  if (typeof p !== "string" || p.length === 0) {
    return "must be a non-empty string";
  }
  if (p.length > 255) {
    return "is longer than 255 characters";
  }
  if ([...p].some((ch) => ch.charCodeAt(0) < 32)) {
    return "contains control characters";
  }
  if (p.includes("\\")) {
    return "uses a backslash; use forward slashes";
  }
  if (p.startsWith("/")) {
    return "is absolute; it must be relative to the package folder";
  }
  if (/^[A-Za-z]:/.test(p)) {
    return "contains a drive letter";
  }
  if (p.includes("://")) {
    return "is a URL; only files inside the package are allowed";
  }
  const parts = p.split("/");
  if (parts.some((part) => part === "")) {
    return "contains an empty path segment";
  }
  if (parts.some((part) => part === "." || part === "..")) {
    return 'contains "." or ".." (it must not leave the package folder)';
  }
  return null;
};

export const audioExtension = (file: string): "wav" | "mp3" | null => {
  const lower = file.toLowerCase();
  if (lower.endsWith(".wav")) {
    return "wav";
  }
  if (lower.endsWith(".mp3")) {
    return "mp3";
  }
  return null;
};

type Obj = Record<string, unknown>;
const isObj = (v: unknown): v is Obj => typeof v === "object" && v !== null && !Array.isArray(v);
const isMs = (v: unknown): v is number => typeof v === "number" && Number.isInteger(v) && v >= 0 && v <= MAX_MS;

/**
 * Validates a narration document (the contents of timing.json). Strict about the contract and
 * silent about nothing: every problem is an issue with a stable code and a path. Unknown fields are
 * ignored, so a later 1.x minor version can add fields without breaking this reader.
 */
export const validateNarrationDocument = (input: unknown, options: ValidateOptions = {}): ValidationResult => {
  const issues: NarrationIssue[] = [];
  const err = (path: string, code: string, message: string) => issues.push({ severity: "error", code, path, message });
  const warn = (path: string, code: string, message: string) => issues.push({ severity: "warning", code, path, message });
  const tolerance = options.overlapToleranceMs ?? 0;

  if (!isObj(input)) {
    err("$", "not-an-object", "The narration document must be a JSON object.");
    return { document: null, issues };
  }

  // --- version first: a different major version may have a different shape entirely.
  const version = input.schemaVersion;
  if (typeof version !== "string" || !VERSION_RE.test(version)) {
    err("schemaVersion", "invalid-version", `Must be a "major.minor.patch" string such as "${NARRATION_SCHEMA_VERSION}".`);
    return { document: null, issues };
  }
  const [major, minor] = version.split(".").map(Number);
  if (major !== SUPPORTED_SCHEMA_MAJOR) {
    err("schemaVersion", "unsupported-schema-version", `Version ${version} is not supported. This reader supports ${SUPPORTED_SCHEMA_MAJOR}.x (current ${NARRATION_SCHEMA_VERSION}).`);
    return { document: null, issues };
  }
  if (minor > Number(NARRATION_SCHEMA_VERSION.split(".")[1])) {
    warn("schemaVersion", "newer-schema-version", `Version ${version} is newer than ${NARRATION_SCHEMA_VERSION}. Unknown fields are ignored.`);
  }

  // --- identity
  if (typeof input.projectId !== "string" || !PROJECT_RE.test(input.projectId) || input.projectId.length > 64) {
    err("projectId", "invalid-value", 'Must be a lowercase slug of up to 64 characters (letters, digits, single hyphens), e.g. "csr-vs-ssr".');
  }
  if (typeof input.title !== "string" || input.title.trim().length === 0 || input.title.length > 200) {
    err("title", "invalid-value", "Must be a non-empty string of up to 200 characters.");
  }
  if (typeof input.language !== "string" || !LANGUAGES.includes(input.language)) {
    err("language", "invalid-value", 'Must be "km", "en" or "mixed".');
  }

  // --- audio
  let audioDurationMs: number | null = null;
  if (!isObj(input.audio)) {
    err("audio", "missing-field", 'The "audio" object ({ "file", "durationMs" }) is required.');
  } else {
    const audio = input.audio;
    const reason = unsafePathReason(audio.file);
    if (reason) {
      err("audio.file", "invalid-file-reference", `The audio file path ${reason}.`);
    } else if (audioExtension(audio.file as string) === null) {
      err("audio.file", "unsupported-audio-format", "Only .wav and .mp3 audio is supported.");
    }
    if (!isMs(audio.durationMs) || audio.durationMs <= 0) {
      err("audio.durationMs", "invalid-timestamp", "Must be a positive integer number of milliseconds (not seconds, not a fraction).");
    } else {
      audioDurationMs = audio.durationMs;
    }
    if (audio.metadata !== undefined) {
      if (!isObj(audio.metadata)) {
        err("audio.metadata", "wrong-type", "Must be an object.");
      } else {
        const m = audio.metadata;
        if (m.format !== undefined && m.format !== "wav" && m.format !== "mp3") {
          err("audio.metadata.format", "invalid-value", 'Must be "wav" or "mp3".');
        } else if (typeof audio.file === "string" && m.format !== undefined && audioExtension(audio.file) !== null && m.format !== audioExtension(audio.file)) {
          err("audio.metadata.format", "invalid-value", `Says ${m.format} but the file name ends in .${audioExtension(audio.file)}.`);
        }
        for (const key of ["sampleRateHz", "bitrateKbps"]) {
          if (m[key] !== undefined && !(typeof m[key] === "number" && Number.isInteger(m[key]) && (m[key] as number) > 0)) {
            err(`audio.metadata.${key}`, "invalid-value", "Must be a positive integer.");
          }
        }
        if (m.channels !== undefined && !(typeof m.channels === "number" && Number.isInteger(m.channels) && m.channels >= 1 && m.channels <= 8)) {
          err("audio.metadata.channels", "invalid-value", "Must be an integer from 1 to 8.");
        }
        if (m.bitDepth !== undefined && ![8, 16, 24, 32].includes(m.bitDepth as number)) {
          err("audio.metadata.bitDepth", "invalid-value", "Must be 8, 16, 24 or 32.");
        }
        if (m.sha256 !== undefined && !(typeof m.sha256 === "string" && SHA256_RE.test(m.sha256))) {
          err("audio.metadata.sha256", "invalid-value", "Must be 64 hexadecimal characters.");
        }
        if (m.synthetic !== undefined && typeof m.synthetic !== "boolean") {
          err("audio.metadata.synthetic", "wrong-type", "Must be true or false.");
        }
      }
    }
  }

  // --- segments
  const segmentIds = new Set<string>();
  const sceneSeen = new Set<string>();
  let currentScene: string | null = null;
  let withScene = 0;
  let previous: { startMs: number; endMs: number } | null = null;
  const ranges: { startMs: number; endMs: number }[] = [];

  if (!Array.isArray(input.segments) || input.segments.length === 0) {
    err("segments", "missing-field", "A non-empty array of segments is required.");
  } else {
    input.segments.forEach((raw: unknown, i: number) => {
      const at = `segments[${i}]`;
      if (!isObj(raw)) {
        err(at, "wrong-type", "Each segment must be an object.");
        return;
      }
      if (typeof raw.id !== "string" || !ID_RE.test(raw.id)) {
        err(`${at}.id`, "invalid-id", "Must be 1-64 characters: letters, digits, \"_\" or \"-\", starting with a letter or digit.");
      } else if (segmentIds.has(raw.id)) {
        err(`${at}.id`, "duplicate-segment-id", `The id "${raw.id}" is used more than once.`);
      } else {
        segmentIds.add(raw.id);
      }
      if (raw.sceneId !== undefined) {
        if (typeof raw.sceneId !== "string" || !ID_RE.test(raw.sceneId)) {
          err(`${at}.sceneId`, "invalid-id", "Must be 1-64 characters: letters, digits, \"_\" or \"-\".");
        } else {
          withScene++;
          if (raw.sceneId !== currentScene) {
            if (sceneSeen.has(raw.sceneId)) {
              err(`${at}.sceneId`, "scene-not-contiguous", `Scene "${raw.sceneId}" appears again after another scene. All segments of a scene must be consecutive.`);
            }
            sceneSeen.add(raw.sceneId);
            currentScene = raw.sceneId;
          }
        }
      }
      if (typeof raw.text !== "string" || raw.text.trim().length === 0) {
        err(`${at}.text`, "empty-text", "The spoken text must be a non-empty string.");
      } else if (raw.text.normalize("NFC") !== raw.text) {
        warn(`${at}.text`, "text-not-nfc", "The text is not Unicode NFC. Normalise it (important for Khmer) so captions and keyword matching behave.");
      }
      if (raw.captionText !== undefined && (typeof raw.captionText !== "string" || raw.captionText.trim().length === 0)) {
        err(`${at}.captionText`, "empty-text", "captionText must be a non-empty string when present.");
      }
      if (raw.audioFile !== undefined) {
        const why = unsafePathReason(raw.audioFile);
        if (why) {
          err(`${at}.audioFile`, "invalid-file-reference", `The segment audio path ${why}.`);
        } else if (audioExtension(raw.audioFile as string) === null) {
          err(`${at}.audioFile`, "unsupported-audio-format", "Only .wav and .mp3 audio is supported.");
        }
      }

      const startOk = isMs(raw.startMs);
      const endOk = isMs(raw.endMs);
      if (!startOk) {
        err(`${at}.startMs`, "invalid-timestamp", "Must be a non-negative integer number of milliseconds.");
      }
      if (!endOk) {
        err(`${at}.endMs`, "invalid-timestamp", "Must be a non-negative integer number of milliseconds.");
      }
      if (!startOk || !endOk) {
        return;
      }
      const startMs = raw.startMs as number;
      const endMs = raw.endMs as number;
      if (endMs <= startMs) {
        err(`${at}.endMs`, "invalid-range", `endMs (${endMs}) must be greater than startMs (${startMs}).`);
        return;
      }
      if (endMs - startMs < 80) {
        warn(at, "segment-very-short", `The segment lasts ${endMs - startMs} ms; it will flash by.`);
      }
      if (previous) {
        if (startMs < previous.startMs) {
          err(`${at}.startMs`, "segment-out-of-order", `Starts at ${startMs} ms, before the previous segment (${previous.startMs} ms). Segments must be sorted by startMs.`);
        } else if (startMs < previous.endMs - tolerance) {
          err(`${at}.startMs`, "segment-overlap", `Starts at ${startMs} ms but the previous segment runs until ${previous.endMs} ms.`);
        }
      }
      if (audioDurationMs !== null && endMs > audioDurationMs) {
        err(`${at}.endMs`, "segment-exceeds-audio", `Ends at ${endMs} ms, after the end of the audio (${audioDurationMs} ms).`);
      }
      previous = { startMs, endMs };
      ranges.push({ startMs, endMs });

      if (raw.words !== undefined) {
        if (!Array.isArray(raw.words) || raw.words.length === 0) {
          err(`${at}.words`, "invalid-words", "Must be a non-empty array when present. Omit it when word timing was not measured.");
        } else {
          let wordEnd = startMs;
          raw.words.forEach((w: unknown, j: number) => {
            const wat = `${at}.words[${j}]`;
            if (!isObj(w) || typeof w.text !== "string" || w.text.length === 0 || !isMs(w.startMs) || !isMs(w.endMs)) {
              err(wat, "invalid-words", "Each word needs a non-empty text and integer startMs / endMs.");
              return;
            }
            if (w.endMs < w.startMs) {
              err(wat, "invalid-words", `endMs (${w.endMs}) is before startMs (${w.startMs}).`);
            } else if (w.startMs < wordEnd) {
              err(wat, "invalid-words", `Starts at ${w.startMs} ms, before the previous word ended or the segment started (${wordEnd} ms).`);
            } else if (w.endMs > endMs) {
              err(wat, "invalid-words", `Ends at ${w.endMs} ms, after the segment (${endMs} ms).`);
            } else {
              wordEnd = w.endMs;
            }
          });
          if (typeof raw.captionText === "string" && raw.captionText !== raw.text) {
            warn(`${at}.words`, "words-not-used-for-captions", "captionText differs from text, so word highlighting is disabled for this caption.");
          }
        }
      }
      if (raw.pronunciation !== undefined) {
        if (!Array.isArray(raw.pronunciation)) {
          err(`${at}.pronunciation`, "wrong-type", "Must be an array.");
        } else {
          raw.pronunciation.forEach((h: unknown, j: number) => {
            if (!isObj(h) || typeof h.term !== "string" || h.term.length === 0 || typeof h.spoken !== "string" || h.spoken.length === 0) {
              err(`${at}.pronunciation[${j}]`, "invalid-value", 'Each hint needs a non-empty "term" and "spoken".');
            }
          });
        }
      }
    });
    if (withScene > 0 && withScene < input.segments.length) {
      warn("segments", "partial-scene-ids", "Only some segments have a sceneId. Segments without one stay in the scene before them.");
    }
  }

  // --- pauses
  if (input.pauses !== undefined) {
    if (!Array.isArray(input.pauses)) {
      err("pauses", "wrong-type", "Must be an array.");
    } else {
      let lastEnd = -1;
      input.pauses.forEach((raw: unknown, i: number) => {
        const at = `pauses[${i}]`;
        if (!isObj(raw) || !isMs(raw.startMs) || !isMs(raw.endMs)) {
          err(at, "pause-invalid", "Each pause needs integer startMs and endMs.");
          return;
        }
        if (raw.endMs <= raw.startMs) {
          err(at, "pause-invalid", `endMs (${raw.endMs}) must be greater than startMs (${raw.startMs}).`);
          return;
        }
        if (raw.startMs < lastEnd) {
          err(at, "pause-invalid", "Pauses must be sorted and must not overlap each other.");
        }
        lastEnd = raw.endMs;
        if (audioDurationMs !== null && raw.endMs > audioDurationMs) {
          err(at, "pause-invalid", `Ends at ${raw.endMs} ms, after the end of the audio (${audioDurationMs} ms).`);
        }
        const pauseStart = raw.startMs;
        const pauseEnd = raw.endMs;
        const hit = ranges.find((r) => pauseStart < r.endMs - tolerance && pauseEnd > r.startMs + tolerance);
        if (hit) {
          err(at, "pause-overlaps-segment", `Overlaps a segment (${hit.startMs}-${hit.endMs} ms). A pause is silence between segments.`);
        }
        if (raw.afterSegmentId !== undefined && !(typeof raw.afterSegmentId === "string" && segmentIds.has(raw.afterSegmentId))) {
          err(`${at}.afterSegmentId`, "invalid-id", "Must be the id of an existing segment.");
        }
        if (raw.reason !== undefined && typeof raw.reason !== "string") {
          err(`${at}.reason`, "wrong-type", "Must be a string.");
        }
      });
    }
  }

  const hasError = issues.some((i) => i.severity === "error");
  return { document: hasError ? null : (input as unknown as NarrationDocument), issues };
};

/**
 * Compares the declared audio duration and the segment ends with the duration measured from the
 * real audio file. Declared-vs-measured differences up to 40 ms are normal (MP3 encoder padding).
 */
export const checkAgainstMeasuredAudio = (doc: Pick<NarrationDocument, "audio" | "segments">, measuredMs: number): NarrationIssue[] => {
  const issues: NarrationIssue[] = [];
  const diff = Math.abs(doc.audio.durationMs - measuredMs);
  if (diff > DURATION_ERROR_MS) {
    issues.push({ severity: "error", code: "audio-duration-mismatch", path: "audio.durationMs", message: `Declares ${doc.audio.durationMs} ms but the audio file is ${measuredMs} ms long (${diff} ms apart). Is the unit right?` });
  } else if (diff > DURATION_WARN_MS) {
    issues.push({ severity: "warning", code: "audio-duration-drift", path: "audio.durationMs", message: `Declares ${doc.audio.durationMs} ms but the audio file is ${measuredMs} ms long (${diff} ms apart).` });
  }
  const last = doc.segments[doc.segments.length - 1];
  if (last && last.endMs > measuredMs + DURATION_WARN_MS) {
    issues.push({ severity: "error", code: "segment-exceeds-audio", path: `segments[${doc.segments.length - 1}].endMs`, message: `Ends at ${last.endMs} ms but the real audio ends at ${measuredMs} ms, so the narration would be cut off.` });
  }
  return issues;
};

export const hasErrors = (issues: readonly NarrationIssue[]): boolean => issues.some((i) => i.severity === "error");
