import { easings, progress } from "./animation";

/**
 * Keyframed values for persistent components that move and transform instead of being replaced.
 * Every result is a pure function of the frame.
 */
export type Key<T> = { at: number; to: T; duration?: number };

export const DEFAULT_MOVE_FRAMES = 22;

export const track = (frame: number, initial: number, keys: readonly Key<number>[]): number => {
  let value = initial;
  let previous = initial;
  for (const key of keys) {
    value += (key.to - previous) * progress(frame, key.at, key.duration ?? DEFAULT_MOVE_FRAMES, easings.inOut);
    previous = key.to;
  }
  return value;
};

/** A box with opacity. `x`/`y` are the top-left corner in canvas px. */
export type Box = { x: number; y: number; w: number; h: number; o: number };

export const box = (x: number, y: number, w: number, h: number, o = 1): Box => ({ x, y, w, h, o });

const FIELDS = ["x", "y", "w", "h", "o"] as const;

export const trackBox = (frame: number, initial: Box, keys: readonly Key<Box>[]): Box => {
  const out = { ...initial };
  for (const field of FIELDS) {
    out[field] = track(frame, initial[field], keys.map((k) => ({ at: k.at, to: k.to[field], duration: k.duration })));
  }
  return out;
};

/** 0 → 1 at `from`, back to 0 at `to` (omit `to` to stay). For things that belong to a span of the story. */
export const between = (frame: number, from: number, to?: number, fadeIn = 14, fadeOut = 12): number =>
  progress(frame, from, fadeIn, easings.smooth) * (to === undefined ? 1 : 1 - progress(frame, to, fadeOut, easings.exit));
