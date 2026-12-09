import { activeIndexAtFrame, activeIndexAtMs, msRangeToFrames, msToFrames, rangeProgress, type FrameRange } from "../frames";
import type { NarrationPause, NarrationSegment, NarrationSource, NarrationWord, NormalizedNarration } from "./types";

export type SceneBoundary = {
  sceneId: string;
  /** Start of the first spoken segment of the scene. */
  startMs: number;
  /** End of the last spoken segment of the scene. */
  endMs: number;
  segmentIds: string[];
};

/**
 * Groups consecutive segments by sceneId. Segments without a sceneId stay in the scene before
 * them (and are ignored before the first scene). Scenes are listed in narration order.
 */
export const sceneBoundaries = (segments: readonly Pick<NarrationSegment, "id" | "sceneId" | "startMs" | "endMs">[]): SceneBoundary[] => {
  const result: SceneBoundary[] = [];
  for (const seg of segments) {
    const current = result[result.length - 1];
    if (seg.sceneId && (!current || current.sceneId !== seg.sceneId)) {
      result.push({ sceneId: seg.sceneId, startMs: seg.startMs, endMs: seg.endMs, segmentIds: [seg.id] });
    } else if (current) {
      current.endMs = Math.max(current.endMs, seg.endMs);
      current.segmentIds.push(seg.id);
    }
  }
  return result;
};

/**
 * Scene slots in ms: a scene owns the time from its first segment to the start of the next
 * scene (so it keeps showing during pauses before the next scene). The first scene starts at 0
 * and the last one ends at `totalMs`.
 */
export const sceneSlotsMs = (boundaries: readonly SceneBoundary[], totalMs: number): { sceneId: string; startMs: number; endMs: number }[] =>
  boundaries.map((b, i) => ({
    sceneId: b.sceneId,
    startMs: i === 0 ? 0 : b.startMs,
    endMs: i === boundaries.length - 1 ? totalMs : boundaries[i + 1].startMs,
  }));

export type TimelineSegment = FrameRange & {
  id: string;
  sceneId?: string;
  index: number;
  text: string;
  captionText?: string;
  /** Start / end on the VIDEO timeline (after the intro offset), in ms. */
  startMs: number;
  endMs: number;
  words?: NarrationWord[];
};

export type TimelinePause = FrameRange & { startMs: number; endMs: number; reason?: string; afterSegmentId?: string };

/** Everything the animation layer needs, in frames, ready to be passed as plain JSON props. */
export type NarrationTimeline = {
  projectId: string;
  language: string;
  source: NarrationSource;
  fps: number;
  introMs: number;
  /** Audio file relative to public/, or null when none exists. */
  audioSrc: string | null;
  /** True when the audio file was found and measured. */
  audioAvailable: boolean;
  /** Narration audio length in ms (measured when available, otherwise declared). */
  audioDurationMs: number;
  /** End of the narration on the video timeline (intro + audio), ms. */
  endMs: number;
  segments: TimelineSegment[];
  pauses: TimelinePause[];
  scenes: SceneBoundary[];
  hasWordTiming: boolean;
  synthetic: boolean;
};

export type TimelineOptions = {
  fps: number;
  introMs?: number;
  audioSrc?: string | null;
  audioAvailable?: boolean;
  /** Measured audio duration; falls back to the declared one. */
  measuredAudioMs?: number | null;
};

/** Frame boundaries come straight from absolute timestamps (frames.ts rule 2): no drift. */
export const buildTimeline = (narration: NormalizedNarration, options: TimelineOptions): NarrationTimeline => {
  const { fps } = options;
  const introMs = options.introMs ?? 0;
  const segments: TimelineSegment[] = narration.segments.map((seg, index) => {
    const startMs = seg.startMs + introMs;
    const endMs = seg.endMs + introMs;
    return {
      id: seg.id,
      ...(seg.sceneId ? { sceneId: seg.sceneId } : {}),
      index,
      text: seg.text,
      ...(seg.captionText ? { captionText: seg.captionText } : {}),
      startMs,
      endMs,
      ...msRangeToFrames(startMs, endMs, fps),
      ...(seg.words ? { words: seg.words.map((w) => ({ text: w.text, startMs: w.startMs + introMs, endMs: w.endMs + introMs })) } : {}),
    };
  });
  const pauses: TimelinePause[] = narration.pauses.map((p) => ({
    startMs: p.startMs + introMs,
    endMs: p.endMs + introMs,
    ...msRangeToFrames(p.startMs + introMs, p.endMs + introMs, fps),
    ...(p.reason ? { reason: p.reason } : {}),
    ...(p.afterSegmentId ? { afterSegmentId: p.afterSegmentId } : {}),
  }));
  const audioDurationMs = options.measuredAudioMs ?? narration.audio.durationMs;
  return {
    projectId: narration.projectId,
    language: narration.language,
    source: narration.source,
    fps,
    introMs,
    audioSrc: options.audioSrc ?? null,
    audioAvailable: options.audioAvailable ?? false,
    audioDurationMs,
    endMs: introMs + audioDurationMs,
    segments,
    pauses,
    scenes: sceneBoundaries(narration.segments).map((b) => ({ ...b, startMs: b.startMs + introMs, endMs: b.endMs + introMs })),
    hasWordTiming: segments.some((s) => s.words !== undefined),
    synthetic: narration.audio.metadata?.synthetic === true,
  };
};

export const findSegment = (timeline: NarrationTimeline, id: string): TimelineSegment | undefined =>
  timeline.segments.find((s) => s.id === id);

/** Segment spoken on `frame` (global frame of the composition), or null during gaps. */
export const segmentAtFrame = (timeline: NarrationTimeline, frame: number): TimelineSegment | null => {
  const i = activeIndexAtFrame(timeline.segments, frame);
  return i >= 0 ? timeline.segments[i] : null;
};

export const segmentAtMs = (timeline: NarrationTimeline, ms: number): TimelineSegment | null => {
  const i = activeIndexAtMs(timeline.segments, ms);
  return i >= 0 ? timeline.segments[i] : null;
};

export const pauseAtFrame = (timeline: NarrationTimeline, frame: number): TimelinePause | null => {
  const i = activeIndexAtFrame(timeline.pauses, frame);
  return i >= 0 ? timeline.pauses[i] : null;
};

/** Relative position (0..1) of `frame` inside a segment. */
export const segmentProgress = (frame: number, segment: Pick<TimelineSegment, "from" | "durationInFrames">): number =>
  rangeProgress(frame, segment);

/** Scene boundary on the global frame axis: the scene starts on the frame of its first segment. */
export const sceneStartFrames = (timeline: NarrationTimeline): { sceneId: string; from: number }[] =>
  timeline.scenes.map((s, i) => ({ sceneId: s.sceneId, from: i === 0 ? 0 : msToFrames(s.startMs, timeline.fps) }));

/* ───────────── narration-driven events ───────────── */

/**
 * Ties a visual event to the narration. Visual choreography stays in Tech Video Studio; the
 * voice studio only needs to export segments. Phrase-level timing is the reliable default.
 */
export type NarrationBinding = {
  /** Segment id from the narration. */
  segment: string;
  /** Which edge of the segment the event is anchored to. Default "start". */
  anchor?: "start" | "end";
  /** Anchor to a word instead: its index or exact text. Needs REAL word timestamps; otherwise the segment edge is used. */
  word?: number | string;
  /** Shift in ms (negative = earlier). */
  offsetMs?: number;
  /** Length of the event in ms. Default: until the end of the segment (at least one frame). */
  durationMs?: number;
};

export type ResolvedBinding = {
  /** False when the segment id does not exist; nothing is guessed. */
  found: boolean;
  /** "word" only when a real word timestamp was used; "segment-fallback" when a word was requested but is unavailable. */
  basis: "segment" | "word" | "segment-fallback" | "missing";
  startMs: number;
  endMs: number;
  from: number;
  to: number;
  durationInFrames: number;
};

const MISSING: ResolvedBinding = { found: false, basis: "missing", startMs: 0, endMs: 0, from: 0, to: 0, durationInFrames: 0 };

export const resolveBinding = (timeline: NarrationTimeline, binding: NarrationBinding): ResolvedBinding => {
  const segment = findSegment(timeline, binding.segment);
  if (!segment) {
    return MISSING;
  }
  let basis: ResolvedBinding["basis"] = "segment";
  let anchorMs = binding.anchor === "end" ? segment.endMs : segment.startMs;
  if (binding.word !== undefined) {
    const word =
      typeof binding.word === "number" ? segment.words?.[binding.word] : segment.words?.find((w) => w.text === binding.word);
    if (word) {
      anchorMs = binding.anchor === "end" ? word.endMs : word.startMs;
      basis = "word";
    } else {
      basis = "segment-fallback";
    }
  }
  const startMs = anchorMs + (binding.offsetMs ?? 0);
  const endMs = binding.durationMs !== undefined ? startMs + binding.durationMs : Math.max(startMs, segment.endMs + (binding.offsetMs ?? 0));
  return { found: true, basis, startMs, endMs, ...msRangeToFrames(startMs, endMs, timeline.fps) };
};

/** Binding names that do not resolve, for validation at load time. */
export const unresolvedBindings = (timeline: NarrationTimeline, bindings: Record<string, NarrationBinding>): string[] =>
  Object.entries(bindings)
    .filter(([, b]) => !resolveBinding(timeline, b).found)
    .map(([name, b]) => `${name} (segment "${b.segment}")`);

/** Pauses are anchors too: the nth pause, for events that should happen "in the silence". */
export const pauseRange = (pause: NarrationPause, introMs: number, fps: number): FrameRange =>
  msRangeToFrames(pause.startMs + introMs, pause.endMs + introMs, fps);
