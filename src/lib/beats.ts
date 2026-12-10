import type { ResolvedVideo } from "../types/video";
import { easings, progress } from "./animation";

/**
 * Narration-driven storyboard timing. A "beat" is one storyboard scene on the frame axis, together with
 * the span of speech inside it. Everything derives from the resolved video, so the same code works for
 * a 20 second clip or a 2 minute one.
 */
export type Beat = {
  sceneId: string;
  /** Scene slot [from, to): includes the pause after the speech. */
  from: number;
  to: number;
  /** Measured phrase boundaries from the narration. Equal to the slot when there is no narration. */
  speechFrom: number;
  speechTo: number;
  measured: boolean;
};

export const beatsFromResolved = (resolved: Pick<ResolvedVideo, "scenes" | "narration">): Beat[] =>
  resolved.scenes.map((scene) => {
    const from = scene.fromFrame;
    const to = from + scene.slotFrames;
    const ids = resolved.narration?.scenes.find((s) => s.sceneId === scene.id)?.segmentIds ?? [];
    const spoken = resolved.narration?.segments.filter((s) => ids.includes(s.id)) ?? [];
    return spoken.length > 0
      ? { sceneId: scene.id, from, to, speechFrom: spoken[0].from, speechTo: spoken[spoken.length - 1].to, measured: true }
      : { sceneId: scene.id, from, to, speechFrom: from, speechTo: to, measured: false };
  });

/**
 * The frame `fraction` of the way through a spoken phrase. This is APPROXIMATE visual timing: only the
 * phrase boundaries are measured. It never claims to follow a particular word.
 */
export const phraseFrame = (beat: Beat, fraction: number): number =>
  Math.round(beat.speechFrom + (beat.speechTo - beat.speechFrom) * Math.min(1, Math.max(0, fraction)));

/** `preferred` frames, shortened when needed so an animation starting at `start` ends inside its beat. */
export const fitDuration = (beat: Beat, start: number, preferred: number, hold = 0): number =>
  Math.max(1, Math.min(preferred, beat.to - hold - start));

/**
 * One number per beat, easing to the next one as each beat begins. Lets a persistent component move,
 * shrink or dim between scenes instead of being replaced.
 */
export const beatValue = (frame: number, beats: readonly Beat[], values: readonly number[], duration = 18): number => {
  let value = values[0] ?? 0;
  for (let i = 1; i < Math.min(beats.length, values.length); i++) {
    const start = beats[i].from;
    const length = fitDuration(beats[i], start, duration);
    value += (values[i] - values[i - 1]) * progress(frame, start, length, easings.inOut);
  }
  return value;
};
