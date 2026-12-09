import type { Point } from "../../lib/animation";

/** File names for image assets are `<pose>.png|webp`, e.g. `thinking.png`. */
export const POSE_NAMES = [
  "neutral",
  "thinking",
  "pointLeft",
  "pointRight",
  "pointUp",
  "explaining",
  "surprised",
  "confused",
  "happy",
  "confident",
] as const;

export type PoseName = (typeof POSE_NAMES)[number];

export const isPoseName = (value: string): value is PoseName => (POSE_NAMES as readonly string[]).includes(value);

/** One entry of a presenter timeline. Frames are relative to the component's parent timeline. */
export type PoseKeyframe = {
  at: number;
  /** Explicit pose. */
  pose?: PoseName;
  /** Or: point toward a canvas position; the pose (left / right / up) is chosen automatically. */
  pointAt?: Point;
};

/** Picks pointLeft / pointRight / pointUp for a presenter standing at `from` looking at `target`. */
export const poseToward = (from: Point, target: Point): PoseName => {
  const dx = target.x - from.x;
  const dy = from.y - target.y;
  if (dy > 520 && Math.abs(dx) < dy * 0.45) {
    return "pointUp";
  }
  return dx < 0 ? "pointLeft" : "pointRight";
};

/** The pose active at `frame` plus the previous one and how long ago the change happened. */
export const resolvePose = (
  timeline: PoseKeyframe[],
  frame: number,
  anchor: Point,
): { pose: PoseName; previous: PoseName; sinceChange: number } => {
  const sorted = [...timeline].sort((a, b) => a.at - b.at);
  const toPose = (k: PoseKeyframe | undefined): PoseName =>
    !k ? "neutral" : k.pose ?? (k.pointAt ? poseToward(anchor, k.pointAt) : "neutral");
  let idx = -1;
  sorted.forEach((k, i) => {
    if (k.at <= frame) {
      idx = i;
    }
  });
  const current = idx >= 0 ? sorted[idx] : undefined;
  const prev = idx > 0 ? sorted[idx - 1] : undefined;
  return {
    pose: toPose(current),
    previous: idx > 0 ? toPose(prev) : toPose(current),
    sinceChange: current ? frame - current.at : 9999,
  };
};
