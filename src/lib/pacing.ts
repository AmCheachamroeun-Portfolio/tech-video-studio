import { DEFAULT_TRANSITION_FRAMES } from "./timing";

/**
 * Pacing guidelines in frames at 30 fps. They are ranges, not fixed durations:
 * pick a value inside the range that suits the idea, and let narration override scene length.
 */
export const FPS = 30;
export const secs = (seconds: number, fps = FPS): number => Math.round(seconds * fps);

export type FrameRange = { min: number; max: number };

export const PACING = {
  /** Text entrances: 0.4 – 0.7 s. */
  textIn: { min: secs(0.4), max: secs(0.7) },
  /** Component entrances: 0.5 – 0.8 s. */
  componentIn: { min: secs(0.5), max: secs(0.8) },
  /** Data movement (packets, requests): 0.8 – 1.5 s. */
  dataMove: { min: secs(0.8), max: secs(1.5) },
  /** Scene transitions: 0.5 – 0.8 s. */
  sceneChange: { min: secs(0.5), max: secs(0.8) },
  /** Important concept scenes: 5 – 10 s. */
  concept: { min: secs(5), max: secs(10) },
  /** Complex explanations: up to 15 s. */
  complex: { min: secs(10), max: secs(15) },
} as const satisfies Record<string, FrameRange>;

/** Ready-to-use durations, chosen inside the ranges above. */
export const DUR = {
  text: secs(0.55),
  component: secs(0.65),
  packet: secs(1.1),
  sceneChange: secs(0.6),
} as const;

export const inRange = (frames: number, range: FrameRange): boolean => frames >= range.min && frames <= range.max;

/** Back-compat: the V1 default transition length is still within the guideline ceiling. */
export const V1_TRANSITION_FRAMES = DEFAULT_TRANSITION_FRAMES;
