import type {
  ResolvedScene,
  SceneDefinition,
  TimingSource,
  TransitionSpec,
} from "../types/video";

export const secondsToFrames = (seconds: number, fps: number): number =>
  Math.round(seconds * fps);

export const framesToSeconds = (frames: number, fps: number): number => frames / fps;

export const msToFrames = (ms: number, fps: number): number => Math.round((ms / 1000) * fps);

export const DEFAULT_TRANSITION_FRAMES = 12;
export const DEFAULT_SCENE_SECONDS = 3;

export type SceneSpan = {
  scene: SceneDefinition;
  startSec: number;
  endSec: number;
  source: TimingSource;
  audioDurationSec?: number;
};

/**
 * Turns scene spans (seconds) into frame positions for a TransitionSeries.
 *
 * Every scene owns a "slot" from its start to the next scene's start. A transition
 * overlaps the end of a scene with the start of the next one, so the sequence is
 * extended by the transition length. The next scene therefore begins exactly on its
 * narration timestamp and the total equals the sum of the slots.
 */
export const layoutScenes = (
  spans: SceneSpan[],
  fps: number,
  totalFrames: number,
  defaultTransition: TransitionSpec = { kind: "fade", durationInFrames: DEFAULT_TRANSITION_FRAMES },
): ResolvedScene[] => {
  const starts = spans.map((s, i) => (i === 0 ? 0 : secondsToFrames(s.startSec, fps)));
  // Keep starts strictly increasing and inside the timeline.
  for (let i = 1; i < starts.length; i++) {
    starts[i] = Math.min(Math.max(starts[i], starts[i - 1] + 1), totalFrames - 1);
  }
  const slots = starts.map((start, i) => (i === spans.length - 1 ? totalFrames : starts[i + 1]) - start);

  return spans.map((span, i) => {
    const spec = span.scene.transitionOut ?? defaultTransition;
    const requested =
      spec.kind === "none" ? 0 : (spec.durationInFrames ?? DEFAULT_TRANSITION_FRAMES);
    const isLast = i === spans.length - 1;
    // A transition can never be longer than either neighbouring slot.
    const transitionFrames = isLast ? 0 : Math.max(0, Math.min(requested, slots[i], slots[i + 1]));
    return {
      ...span.scene,
      startSec: span.startSec,
      endSec: span.endSec,
      timingSource: span.source,
      audioDurationSec: span.audioDurationSec,
      fromFrame: starts[i],
      slotFrames: slots[i],
      sequenceFrames: slots[i] + transitionFrames,
      transitionFrames,
    };
  });
};

/** Total timeline length implied by a TransitionSeries. Must equal the composition duration. */
export const seriesDuration = (scenes: ResolvedScene[]): number =>
  scenes.reduce((sum, s) => sum + s.sequenceFrames - s.transitionFrames, 0);
