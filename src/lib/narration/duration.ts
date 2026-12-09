import { msToFramesCeil } from "../frames";
import { resolveBinding, type NarrationBinding, type NarrationTimeline } from "./timeline";

export type DurationInput = {
  fps: number;
  /** Narration audio length in ms (measured when possible). */
  audioDurationMs: number;
  /** End of the last segment, ms on the narration timeline. */
  lastSegmentEndMs: number;
  /** End of the last pause, ms on the narration timeline (0 when none). */
  lastPauseEndMs?: number;
  /** Silent / visual lead-in before the narration starts. Default 0. */
  introMs?: number;
  /** Time kept after the narration ends. Default 600 ms. */
  tailMs?: number;
  /** Extra outro after everything else. Default 0. */
  outroMs?: number;
  /** When the last narration-driven animation finishes (video timeline, ms), so it is never cut off. */
  animationEndMs?: number;
};

export type DurationResult = {
  /** Where the narration ends on the video timeline (intro + audio), ms. */
  narrationEndMs: number;
  /** Where the content ends (narration + tail, or the last animation, whichever is later), ms. */
  contentEndMs: number;
  totalMs: number;
  /** Composition length: total time rounded UP, so the last audio sample is never cut. */
  totalFrames: number;
};

export const DEFAULT_TAIL_MS = 600;

/**
 * The composition length of a narration-driven video. There is no fixed or maximum duration:
 *
 *   narrationEnd = intro + max(audio, last segment, last pause)
 *   contentEnd   = max(narrationEnd + tail, animationEnd)
 *   total        = contentEnd + outro        (rounded up to whole frames)
 *
 * Pauses are silences INSIDE the audio, so they are already part of the audio length. The audio
 * is never retimed or sped up: a longer narration simply gives a longer video.
 */
export const computeNarrationDuration = (input: DurationInput): DurationResult => {
  const introMs = input.introMs ?? 0;
  const spoken = Math.max(input.audioDurationMs, input.lastSegmentEndMs, input.lastPauseEndMs ?? 0);
  const narrationEndMs = introMs + spoken;
  const contentEndMs = Math.max(narrationEndMs + (input.tailMs ?? DEFAULT_TAIL_MS), input.animationEndMs ?? 0);
  const totalMs = contentEndMs + (input.outroMs ?? 0);
  return { narrationEndMs, contentEndMs, totalMs, totalFrames: Math.max(1, msToFramesCeil(totalMs, input.fps)) };
};

/** Latest end among named bindings (video timeline, ms): the "required animation completion time". */
export const latestBindingEndMs = (timeline: NarrationTimeline, bindings: Record<string, NarrationBinding> | undefined): number => {
  let latest = 0;
  for (const binding of Object.values(bindings ?? {})) {
    const resolved = resolveBinding(timeline, binding);
    if (resolved.found) {
      latest = Math.max(latest, resolved.endMs);
    }
  }
  return latest;
};
