/**
 * Centralised time <-> frame conversion. Every other module (scenes, captions, audio, narration
 * bindings, presenter plans) must use these functions instead of rounding on its own.
 *
 * Rules (documented in docs/NARRATION_FORMAT.md, "Timing and frames"):
 *  1. The canonical unit is an integer number of milliseconds on the audio timeline.
 *  2. A time BOUNDARY (a segment start, a segment end, a cue start) becomes a frame with
 *     round-half-up on the ABSOLUTE time: frame = floor(ms * fps / 1000 + 0.5). Boundaries are never
 *     derived by adding rounded durations together, so rounding error cannot accumulate: after
 *     three hours the last boundary is still within half a frame of its true time.
 *  3. A frame range is [from, to): `from` is the boundary of the start, `to` the boundary of the
 *     end, and the duration is `to - from`. Neighbouring ranges that share a timestamp share a
 *     frame boundary, so they never overlap and never leave a one-frame gap.
 *  4. A range is always at least one frame long, so a very short segment is not silently dropped.
 *  5. A TOTAL DURATION rounds UP (Math.ceil), so the last audio sample is never cut off.
 *  6. Frames -> ms rounds half up to an integer; msToFrames(framesToMs(f)) === f for every f when
 *     fps < 1000 (tested for 24, 25, 30, 50, 60, 120 fps).
 */

export type FrameRange = {
  /** First frame of the range (inclusive). */
  from: number;
  /** End of the range (exclusive). */
  to: number;
  durationInFrames: number;
};

/** Absolute millisecond timestamp to a frame boundary (round half up). */
export const msToFrames = (ms: number, fps: number): number => Math.floor((ms * fps + 500) / 1000);

/** Total duration in milliseconds to a frame count that covers all of it (round up). */
export const msToFramesCeil = (ms: number, fps: number): number => Math.ceil((ms * fps) / 1000);

/** Frame to the integer millisecond at which it starts (round half up). */
export const framesToMs = (frames: number, fps: number): number => Math.floor((frames * 1000 + fps / 2) / fps);

export const secondsToFrames = (seconds: number, fps: number): number => msToFrames(Math.round(seconds * 1000), fps);

export const framesToSeconds = (frames: number, fps: number): number => frames / fps;

/** Frame range of a [startMs, endMs) interval, derived from the two absolute timestamps. */
export const msRangeToFrames = (startMs: number, endMs: number, fps: number): FrameRange => {
  const from = msToFrames(startMs, fps);
  const to = Math.max(msToFrames(endMs, fps), from + 1);
  return { from, to, durationInFrames: to - from };
};

/** Duration in frames of a [startMs, endMs) interval (never less than one frame). */
export const segmentDurationFrames = (startMs: number, endMs: number, fps: number): number =>
  msRangeToFrames(startMs, endMs, fps).durationInFrames;

/** Position of `frame` inside a range, 0 at the first frame and 1 at (and after) the end. */
export const rangeProgress = (frame: number, range: Pick<FrameRange, "from" | "durationInFrames">): number =>
  Math.min(1, Math.max(0, (frame - range.from) / range.durationInFrames));

/**
 * Index of the range that contains `frame`, or -1. Ranges must be sorted by `from`.
 * Binary search, so a three-hour timeline with thousands of segments stays cheap per frame.
 * When ranges touch ([a,b) then [b,c)) the later one owns frame b.
 */
export const activeIndexAtFrame = (ranges: readonly Pick<FrameRange, "from" | "to">[], frame: number): number => {
  let lo = 0;
  let hi = ranges.length - 1;
  let found = -1;
  while (lo <= hi) {
    const mid = (lo + hi) >> 1;
    if (ranges[mid].from <= frame) {
      found = mid;
      lo = mid + 1;
    } else {
      hi = mid - 1;
    }
  }
  return found >= 0 && frame < ranges[found].to ? found : -1;
};

/** Same lookup in milliseconds: start <= ms < end. Items must be sorted by startMs. */
export const activeIndexAtMs = (items: readonly { startMs: number; endMs: number }[], ms: number): number => {
  let lo = 0;
  let hi = items.length - 1;
  let found = -1;
  while (lo <= hi) {
    const mid = (lo + hi) >> 1;
    if (items[mid].startMs <= ms) {
      found = mid;
      lo = mid + 1;
    } else {
      hi = mid - 1;
    }
  }
  return found >= 0 && ms < items[found].endMs ? found : -1;
};

/** The item (cue or segment) shown on `frame`, using the frame boundaries of rule 2. */
export const activeItemAtFrame = <T extends { startMs: number; endMs: number }>(
  items: readonly T[],
  frame: number,
  fps: number,
): T | null => {
  const ranges = items.map((item) => msRangeToFrames(item.startMs, item.endMs, fps));
  const i = activeIndexAtFrame(ranges, frame);
  return i >= 0 ? items[i] : null;
};
