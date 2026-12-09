import React, { createContext, useContext } from "react";
import { useCurrentFrame } from "remotion";
import { rangeProgress } from "../../lib/frames";
import {
  findSegment,
  resolveBinding,
  type NarrationBinding,
  type NarrationTimeline,
  type ResolvedBinding,
  type TimelineSegment,
} from "../../lib/narration/timeline";

/**
 * Narration-driven animation hooks.
 *
 * Scenes live inside a TransitionSeries, so `useCurrentFrame()` there is LOCAL to the scene.
 * Narration times are on the VIDEO timeline, so every scene is wrapped in `SceneFrameProvider`
 * with its start frame and `useGlobalFrame()` returns `local + fromFrame`. Captions and the
 * presenter sit outside the series and already see the global frame.
 */

const TimelineContext = createContext<{ timeline: NarrationTimeline | null; events: Record<string, NarrationBinding> | undefined } | null>(null);
const SceneFromContext = createContext<number>(0);

export const NarrationProvider: React.FC<{
  timeline: NarrationTimeline | undefined;
  events?: Record<string, NarrationBinding>;
  children: React.ReactNode;
}> = ({ timeline, events, children }) => (
  <TimelineContext.Provider value={{ timeline: timeline ?? null, events }}>{children}</TimelineContext.Provider>
);

export const SceneFrameProvider: React.FC<{ fromFrame: number; children: React.ReactNode }> = ({ fromFrame, children }) => (
  <SceneFromContext.Provider value={fromFrame}>{children}</SceneFromContext.Provider>
);

/** The narration timeline, or null when the video has no narration package. */
export const useNarrationTimeline = (): NarrationTimeline | null => useContext(TimelineContext)?.timeline ?? null;

/** Frame on the video timeline, also correct inside a scene (where the Remotion frame is local). */
export const useGlobalFrame = (): number => useCurrentFrame() + useContext(SceneFromContext);

export type NarrationState = {
  /** False when there is no narration or the id does not exist; the animation should then fall back to its own timing. */
  found: boolean;
  /** The frame is inside the range. */
  active: boolean;
  /** The range has begun (stays true afterwards): use it to keep things on screen. */
  started: boolean;
  ended: boolean;
  /** 0 → 1 across the range. */
  progress: number;
  /** Global frame. */
  frame: number;
  /** Range on the video timeline. */
  from: number;
  to: number;
  /** Same range relative to the current scene, for use with Remotion's local `interpolate`. */
  localFrom: number;
  localTo: number;
  /** "segment", "word", or "segment-fallback" when a word was asked for but real word timing is missing. */
  basis: ResolvedBinding["basis"];
};

const NONE: Omit<NarrationState, "frame"> = {
  found: false,
  active: false,
  started: false,
  ended: false,
  progress: 0,
  from: 0,
  to: 0,
  localFrom: 0,
  localTo: 0,
  basis: "missing",
};

const stateFor = (
  timeline: NarrationTimeline | null,
  binding: NarrationBinding | null,
  frame: number,
  sceneFrom: number,
): NarrationState => {
  if (!timeline || !binding) {
    return { ...NONE, frame };
  }
  const r = resolveBinding(timeline, binding);
  if (!r.found) {
    return { ...NONE, frame };
  }
  return {
    found: true,
    active: frame >= r.from && frame < r.to,
    started: frame >= r.from,
    ended: frame >= r.to,
    progress: rangeProgress(frame, r),
    frame,
    from: r.from,
    to: r.to,
    localFrom: r.from - sceneFrom,
    localTo: r.to - sceneFrom,
    basis: r.basis,
  };
};

/** State of one narration segment (by id). */
export const useNarrationSegment = (id: string): NarrationState => {
  const timeline = useNarrationTimeline();
  const sceneFrom = useContext(SceneFromContext);
  const frame = useGlobalFrame();
  return stateFor(timeline, { segment: id }, frame, sceneFrom);
};

/**
 * State of a named event from `config.narration.events`, or of an inline binding.
 * Unknown names report `found: false` instead of guessing.
 */
export const useNarrationEvent = (nameOrBinding: string | NarrationBinding): NarrationState => {
  const ctx = useContext(TimelineContext);
  const sceneFrom = useContext(SceneFromContext);
  const frame = useGlobalFrame();
  const binding =
    typeof nameOrBinding === "string" ? (ctx?.events?.[nameOrBinding] ?? null) : nameOrBinding;
  return stateFor(ctx?.timeline ?? null, binding, frame, sceneFrom);
};

/** The segment being spoken right now (or null in a pause / outside the narration). */
export const useActiveSegment = (): TimelineSegment | null => {
  const timeline = useNarrationTimeline();
  const frame = useGlobalFrame();
  if (!timeline) {
    return null;
  }
  return timeline.segments.find((s) => frame >= s.from && frame < s.to) ?? null;
};

export { findSegment };
