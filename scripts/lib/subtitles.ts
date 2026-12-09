import type { NarrationSegment } from "../../src/lib/narration/types";

const pad = (n: number, width: number) => String(n).padStart(width, "0");

const clock = (ms: number, separator: "," | "."): string => {
  const h = Math.floor(ms / 3_600_000);
  const m = Math.floor((ms % 3_600_000) / 60_000);
  const s = Math.floor((ms % 60_000) / 1000);
  return `${pad(h, 2)}:${pad(m, 2)}:${pad(s, 2)}${separator}${pad(ms % 1000, 3)}`;
};

const cueText = (seg: NarrationSegment) => seg.captionText ?? seg.text;

/** SRT for a list of segments (one cue per segment, 1-based numbering). */
export const formatSrt = (segments: NarrationSegment[]): string =>
  segments.map((seg, i) => `${i + 1}\n${clock(seg.startMs, ",")} --> ${clock(seg.endMs, ",")}\n${cueText(seg)}\n`).join("\n");

/** WebVTT for a list of segments. */
export const formatVtt = (segments: NarrationSegment[]): string =>
  `WEBVTT\n\n${segments.map((seg) => `${seg.id}\n${clock(seg.startMs, ".")} --> ${clock(seg.endMs, ".")}\n${cueText(seg)}\n`).join("\n")}`;
