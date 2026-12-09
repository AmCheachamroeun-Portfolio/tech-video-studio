import type { Point } from "../../lib/animation";
import { resolveBinding, type NarrationBinding, type NarrationTimeline } from "../../lib/narration/timeline";
import { msToFrames } from "../../lib/frames";
import type { PoseKeyframe, PoseName } from "./poses";

/**
 * Presenter reactions tied to narration segments. One rule = "when this segment starts (or ends),
 * show this pose". Rules are data inside the video, not in the narration file.
 */
export type ReactionRule = {
  segment: string;
  anchor?: "start" | "end";
  offsetMs?: number;
  pose?: PoseName;
  /** Point toward a canvas position; the pose is chosen from the presenter's side. */
  pointAt?: Point;
};

export type VisibilityRule = Pick<NarrationBinding, "segment" | "anchor" | "offsetMs">;

export type PresenterPlanOptions = {
  /** Reactions closer together than this are merged: the later one is dropped. Default 1500 ms. */
  minHoldMs?: number;
  /** When the presenter appears / disappears, relative to narration. Default: from the start, never exits. */
  visibleFrom?: VisibilityRule;
  visibleUntil?: VisibilityRule;
};

export type PresenterPlan = {
  timeline: PoseKeyframe[];
  enterAt: number;
  exitAt?: number;
  /** Rules that were not applied, with the reason. Nothing is dropped silently. */
  skipped: { rule: ReactionRule; reason: string }[];
};

const sameReaction = (a: ReactionRule, b: ReactionRule): boolean =>
  a.pose === b.pose && a.pointAt?.x === b.pointAt?.x && a.pointAt?.y === b.pointAt?.y;

/**
 * Turns reaction rules into a presenter timeline on global frames. It avoids a reaction change on
 * every sentence: a rule that repeats the current reaction, or arrives within `minHoldMs` of the
 * previous one, is skipped (and reported). The first rule always applies.
 */
export const buildPresenterPlan = (timeline: NarrationTimeline, rules: ReactionRule[], options: PresenterPlanOptions = {}): PresenterPlan => {
  const minHold = msToFrames(options.minHoldMs ?? 1500, timeline.fps);
  const skipped: PresenterPlan["skipped"] = [];
  const resolved = rules
    .map((rule) => ({ rule, at: resolveBinding(timeline, { segment: rule.segment, anchor: rule.anchor, offsetMs: rule.offsetMs }) }))
    .filter(({ rule, at }) => {
      if (!at.found) {
        skipped.push({ rule, reason: `segment "${rule.segment}" does not exist` });
        return false;
      }
      if (!rule.pose && !rule.pointAt) {
        skipped.push({ rule, reason: "needs a pose or a pointAt target" });
        return false;
      }
      return true;
    })
    .sort((a, b) => a.at.from - b.at.from);

  const keyframes: PoseKeyframe[] = [];
  let last: { rule: ReactionRule; at: number } | null = null;
  for (const { rule, at } of resolved) {
    if (last && sameReaction(last.rule, rule)) {
      skipped.push({ rule, reason: "repeats the current reaction" });
      continue;
    }
    if (last && at.from - last.at < minHold) {
      skipped.push({ rule, reason: `only ${at.from - last.at} frames after the previous reaction (minimum ${minHold})` });
      continue;
    }
    keyframes.push({ at: at.from, ...(rule.pose ? { pose: rule.pose } : { pointAt: rule.pointAt }) });
    last = { rule, at: at.from };
  }

  const enter = options.visibleFrom ? resolveBinding(timeline, options.visibleFrom) : null;
  const exit = options.visibleUntil ? resolveBinding(timeline, options.visibleUntil) : null;
  return {
    timeline: keyframes,
    enterAt: enter?.found ? enter.from : 0,
    ...(exit?.found ? { exitAt: exit.from } : {}),
    skipped,
  };
};
