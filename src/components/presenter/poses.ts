import type { Point } from "../../lib/animation";

/** File names for image assets are `<pose>.png|webp`, e.g. `thinking.png`. */
export const POSE_NAMES = [
  "neutral",
  "thinking",
  "pointLeft",
  "pointRight",
  "pointUp",
  "pointUpRight",
  "pointUpLeft",
  "explaining",
  "surprised",
  "confused",
  "happy",
  "confident",
] as const;

export type PoseName = (typeof POSE_NAMES)[number];

export const isPoseName = (value: string): value is PoseName => (POSE_NAMES as readonly string[]).includes(value);

/**
 * When to use which reaction (educational context). Not every scene needs a presenter.
 *  neutral    introduction, calm standby
 *  thinking   questions and problems
 *  point*     directing attention toward a diagram element. pointUpRight (a diagonal point up and to the
 *             right) is the default; pointUpLeft is its horizontal mirror when a pack allows mirroring
 *  surprised  important discoveries or misconceptions
 *  explaining technical explanations
 *  confident  conclusions and takeaways
 *  happy / confused are optional extras (not in the personal pack, see fallbacks)
 */
export const POSE_USAGE: Record<PoseName, string> = {
  neutral: "introduction",
  thinking: "questions and problems",
  pointLeft: "directing attention to the left",
  pointRight: "directing attention to the right",
  pointUp: "directing attention upward",
  pointUpRight: "directing attention diagonally up and to the right (default pointing reaction)",
  pointUpLeft: "directing attention diagonally up and to the left (mirror of pointUpRight)",
  explaining: "technical explanations",
  surprised: "discoveries and misconceptions",
  confused: "a problem that is not yet understood",
  happy: "a success",
  confident: "conclusions and takeaways",
};

/**
 * A pack does not have to contain every pose. A missing pose is replaced by the first available one here
 * (finally `neutral`). Mirroring is separate and opt-in (see `resolvePoseFile`): it is only used when the
 * caller allows it AND the pack lists a source pose for it in `mirrors`.
 */
export const POSE_FALLBACKS: Record<PoseName, PoseName[]> = {
  neutral: [],
  thinking: ["neutral"],
  pointLeft: ["pointUpLeft", "explaining", "neutral"],
  pointRight: ["pointUpRight", "explaining", "neutral"],
  pointUp: ["pointUpRight", "pointRight", "explaining", "neutral"],
  pointUpRight: ["pointRight", "explaining", "neutral"],
  pointUpLeft: ["pointLeft", "explaining", "neutral"],
  explaining: ["neutral"],
  surprised: ["explaining", "neutral"],
  confused: ["thinking", "neutral"],
  happy: ["confident", "neutral"],
  confident: ["neutral"],
};

/** The pose to actually show, given the poses a pack provides. */
export const resolveAvailablePose = (pose: PoseName, available: readonly PoseName[]): PoseName => {
  if (available.includes(pose)) {
    return pose;
  }
  return POSE_FALLBACKS[pose].find((p) => available.includes(p)) ?? "neutral";
};

/** Which file to show for a pose, and whether to flip it horizontally. The file itself is never modified. */
export type PoseFile = { file: PoseName; flip: boolean };

/** `mirrors[pose] = source` means: `pose` may be drawn as a horizontally flipped copy of `source`. */
export type PoseMirrors = Partial<Record<PoseName, PoseName>>;

/**
 * Picks the file for `pose`: the pose itself, else (only if `allowMirror`) a flipped copy of its mirror source,
 * else the first fallback that is available (each fallback may also be mirrored when allowed), else `neutral`.
 */
export const resolvePoseFile = (
  pose: PoseName,
  available: readonly PoseName[],
  mirrors: PoseMirrors = {},
  allowMirror = false,
): PoseFile => {
  for (const candidate of [pose, ...POSE_FALLBACKS[pose]]) {
    if (available.includes(candidate)) {
      return { file: candidate, flip: false };
    }
    const source = mirrors[candidate];
    if (allowMirror && source && available.includes(source)) {
      return { file: source, flip: true };
    }
  }
  return { file: "neutral", flip: false };
};

/** One entry of a presenter timeline. Frames are relative to the component's parent timeline. */
export type PoseKeyframe = {
  at: number;
  /** Explicit pose. */
  pose?: PoseName;
  /** Or: point toward a canvas position; the pose (pointUpRight / pointUpLeft / pointUp) is chosen automatically. */
  pointAt?: Point;
};

/**
 * Picks the pointing pose for a presenter standing at `from` looking at `target`. The default is the diagonal
 * up-right point; a target to the left gives `pointUpLeft` (the mirrored pose, or a fallback when mirroring
 * is off). A target almost exactly above (within 60 px sideways) gives `pointUp`.
 */
export const poseToward = (from: Point, target: Point): PoseName => {
  const dx = target.x - from.x;
  const dy = from.y - target.y;
  if (dy > 520 && Math.abs(dx) < 60) {
    return "pointUp";
  }
  return dx < 0 ? "pointUpLeft" : "pointUpRight";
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
