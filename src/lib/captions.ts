import { parseSrt, parseVtt } from "@remotion/captions";
import type { Caption } from "@remotion/captions";
import type { CaptionCue, CaptionWord, TimingSource } from "../types/video";
import { splitTokens } from "./text";

export type CaptionFormat = "srt" | "vtt" | "json";

export const inferCaptionFormat = (file: string): CaptionFormat => {
  const lower = file.toLowerCase();
  if (lower.endsWith(".srt")) {
    return "srt";
  }
  if (lower.endsWith(".vtt")) {
    return "vtt";
  }
  return "json";
};

const cleanText = (text: string): string =>
  text
    .replace(/<[^>]+>/g, "")
    .replace(/\s*\n\s*/g, " ")
    .trim();

const toCue = (
  id: string,
  text: string,
  startMs: number,
  endMs: number,
  timing: TimingSource,
  words?: CaptionWord[],
): CaptionCue => ({
  id,
  text: cleanText(text),
  startMs: Math.round(startMs),
  endMs: Math.round(Math.max(endMs, startMs + 1)),
  timing,
  ...(words && words.length > 0 ? { words } : {}),
});

const fromCaptions = (captions: Caption[], timing: TimingSource): CaptionCue[] =>
  captions
    .filter((c) => cleanText(c.text).length > 0)
    .map((c, i) => toCue(`cue-${i}`, c.text, c.startMs, c.endMs, timing));

/** SRT cues carry real timestamps from the file, so they are `actual`. */
export const parseSrtCues = (input: string): CaptionCue[] =>
  fromCaptions(parseSrt({ input }).captions, "actual");

export const parseVttCues = (input: string): CaptionCue[] =>
  fromCaptions(parseVtt({ input }).captions, "actual");

type JsonWord = {
  text?: unknown;
  word?: unknown;
  start?: unknown;
  end?: unknown;
  startMs?: unknown;
  endMs?: unknown;
};

type JsonCue = JsonWord & { words?: unknown; id?: unknown };

const num = (v: unknown): number | null => (typeof v === "number" && Number.isFinite(v) ? v : null);

/** Reads either seconds (`start`/`end`) or milliseconds (`startMs`/`endMs`). */
const readRange = (item: JsonWord): { startMs: number; endMs: number } | null => {
  const sMs = num(item.startMs);
  const eMs = num(item.endMs);
  if (sMs !== null && eMs !== null) {
    return { startMs: sMs, endMs: eMs };
  }
  const s = num(item.start);
  const e = num(item.end);
  if (s !== null && e !== null) {
    return { startMs: s * 1000, endMs: e * 1000 };
  }
  return null;
};

/**
 * Words are kept only if EVERY word has a valid, ordered timestamp inside the cue.
 * Otherwise they are dropped entirely: word-level timing is never invented.
 */
const readWords = (raw: unknown, cueStart: number, cueEnd: number): CaptionWord[] | undefined => {
  if (!Array.isArray(raw) || raw.length === 0) {
    return undefined;
  }
  const words: CaptionWord[] = [];
  let previousEnd = cueStart - 1;
  for (const item of raw as JsonWord[]) {
    const text = typeof item.text === "string" ? item.text : typeof item.word === "string" ? item.word : null;
    const range = readRange(item);
    if (text === null || range === null) {
      return undefined;
    }
    if (range.startMs < previousEnd - 1 || range.endMs < range.startMs || range.endMs > cueEnd + 50) {
      return undefined;
    }
    words.push({ text, startMs: Math.round(range.startMs), endMs: Math.round(range.endMs) });
    previousEnd = range.endMs;
  }
  return words;
};

/**
 * Timing JSON accepts any of:
 *   { "cues": [ { "text", "start", "end", "words"?: [...] } ] }   (seconds)
 *   [ { "text", "startMs", "endMs" } ]                            (milliseconds, Remotion Caption[])
 * A top-level `"timing": "estimated"` marks every cue as estimated; the default is `actual`.
 */
export const parseTimingJson = (input: unknown): CaptionCue[] => {
  const root = input as { cues?: unknown; timing?: unknown } | unknown[];
  const list = Array.isArray(root) ? root : Array.isArray(root?.cues) ? root.cues : null;
  if (!list) {
    throw new Error('Timing JSON must be an array or an object with a "cues" array.');
  }
  const timing: TimingSource =
    !Array.isArray(root) && root.timing === "estimated" ? "estimated" : "actual";
  const cues: CaptionCue[] = [];
  (list as JsonCue[]).forEach((item, i) => {
    const text = typeof item.text === "string" ? item.text : null;
    const range = readRange(item);
    if (text === null || range === null || cleanText(text).length === 0) {
      return;
    }
    const id = typeof item.id === "string" ? item.id : `cue-${i}`;
    cues.push(
      toCue(id, text, range.startMs, range.endMs, timing, readWords(item.words, range.startMs, range.endMs)),
    );
  });
  return cues;
};

export const parseCaptionText = (format: CaptionFormat, text: string): CaptionCue[] => {
  if (format === "srt") {
    return parseSrtCues(text);
  }
  if (format === "vtt") {
    return parseVttCues(text);
  }
  return parseTimingJson(JSON.parse(text));
};

export const offsetCues = (cues: CaptionCue[], offsetMs: number, prefix: string): CaptionCue[] =>
  cues.map((cue) => ({
    ...cue,
    id: `${prefix}-${cue.id}`,
    startMs: cue.startMs + offsetMs,
    endMs: cue.endMs + offsetMs,
    ...(cue.words
      ? {
          words: cue.words.map((w) => ({
            ...w,
            startMs: w.startMs + offsetMs,
            endMs: w.endMs + offsetMs,
          })),
        }
      : {}),
  }));

/**
 * Splits long cues into shorter pages so only a little text is on screen at once.
 * Breaks only fall on word boundaries (ICU segmentation for Khmer). The time is divided
 * proportionally to text length, so pages created this way are marked `estimated`
 * and carry no word timestamps. Cues that already fit are returned unchanged.
 */
export const paginateCues = (cues: CaptionCue[], maxChars: number): CaptionCue[] => {
  const result: CaptionCue[] = [];
  for (const cue of cues) {
    if (cue.text.length <= maxChars) {
      result.push(cue);
      continue;
    }
    const tokens = splitTokens(cue.text);
    const pages: string[] = [];
    let current = "";
    for (const token of tokens) {
      if (current.length + token.length > maxChars && current.trim().length > 0) {
        pages.push(current.trim());
        current = token.trimStart();
      } else {
        current += token;
      }
    }
    if (current.trim().length > 0) {
      pages.push(current.trim());
    }
    const totalChars = pages.reduce((sum, p) => sum + p.length, 0);
    const span = cue.endMs - cue.startMs;
    let cursor = cue.startMs;
    pages.forEach((page, i) => {
      const end = i === pages.length - 1 ? cue.endMs : cursor + (span * page.length) / totalChars;
      result.push({
        id: `${cue.id}-p${i}`,
        text: page,
        startMs: Math.round(cursor),
        endMs: Math.round(end),
        timing: "estimated",
      });
      cursor = end;
    });
  }
  return result;
};

export const activeCue = (cues: CaptionCue[], ms: number): CaptionCue | null => {
  for (const cue of cues) {
    if (ms >= cue.startMs && ms < cue.endMs) {
      return cue;
    }
  }
  return null;
};
