import { Easing, interpolate, spring } from "remotion";

/** Shared easing curves. All motion in the studio uses these so it feels consistent. */
export const easings = {
  /** Fast start, long settle. Default for entrances. */
  smooth: Easing.bezier(0.16, 1, 0.3, 1),
  /** Symmetric ease for moves and camera drifts. */
  inOut: Easing.bezier(0.65, 0, 0.35, 1),
  /** Gentle exit. */
  exit: Easing.bezier(0.4, 0, 1, 1),
  linear: Easing.linear,
};

export type EasingFn = (t: number) => number;

/** 0..1 progress between `start` and `start + duration` frames, clamped. */
export const progress = (
  frame: number,
  start: number,
  duration: number,
  easing: EasingFn = easings.smooth,
): number =>
  interpolate(frame, [start, start + Math.max(1, duration)], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing,
  });

/** Critically damped spring (no bounce) as 0..1. */
export const settle = (
  frame: number,
  fps: number,
  delay = 0,
  durationInFrames?: number,
): number =>
  spring({
    frame: frame - delay,
    fps,
    config: { damping: 200 },
    durationInFrames,
  });

/** Frame delay for item `index` in a staggered group. */
export const stagger = (index: number, gapFrames: number, offset = 0): number =>
  offset + index * gapFrames;

export type Direction = "none" | "up" | "down" | "left" | "right";

/** Unit vector a slide travels FROM for the given direction. */
export const directionVector = (direction: Direction): { x: number; y: number } => {
  switch (direction) {
    case "up":
      return { x: 0, y: 1 };
    case "down":
      return { x: 0, y: -1 };
    case "left":
      return { x: 1, y: 0 };
    case "right":
      return { x: -1, y: 0 };
    default:
      return { x: 0, y: 0 };
  }
};

export type Point = { x: number; y: number };

export const pathLength = (points: Point[]): number => {
  let total = 0;
  for (let i = 1; i < points.length; i++) {
    total += Math.hypot(points[i].x - points[i - 1].x, points[i].y - points[i - 1].y);
  }
  return total;
};

/** Position and heading at fraction `t` (0..1) along a polyline. */
export const pointAlong = (
  points: Point[],
  t: number,
): { x: number; y: number; angle: number } => {
  if (points.length === 1) {
    return { ...points[0], angle: 0 };
  }
  const clamped = Math.min(1, Math.max(0, t));
  const total = pathLength(points);
  let remaining = clamped * total;
  for (let i = 1; i < points.length; i++) {
    const a = points[i - 1];
    const b = points[i];
    const seg = Math.hypot(b.x - a.x, b.y - a.y);
    if (remaining <= seg || i === points.length - 1) {
      const local = seg === 0 ? 0 : Math.min(1, remaining / seg);
      return {
        x: a.x + (b.x - a.x) * local,
        y: a.y + (b.y - a.y) * local,
        angle: (Math.atan2(b.y - a.y, b.x - a.x) * 180) / Math.PI,
      };
    }
    remaining -= seg;
  }
  return { ...points[points.length - 1], angle: 0 };
};

export const pointsToPath = (points: Point[]): string =>
  points.map((p, i) => `${i === 0 ? "M" : "L"}${p.x} ${p.y}`).join(" ");

/** Clamp a value into the inclusive range. */
export const clamp = (value: number, min: number, max: number): number =>
  Math.min(max, Math.max(min, value));
