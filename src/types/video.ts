import type { NarrationBinding, NarrationTimeline } from "../lib/narration/timeline";
import type { Theme } from "./theme";

/**
 * `actual`    - measured from real audio, or a timestamp exported from the TTS studio.
 * `estimated` - a planning value used while narration is missing. Never presented as real.
 */
export type TimingSource = "actual" | "estimated";

export type CaptionLanguage = "km" | "en" | "mixed";

export type CaptionWord = {
  text: string;
  startMs: number;
  endMs: number;
};

/** One subtitle cue. Times are milliseconds on the composition timeline. */
export type CaptionCue = {
  id: string;
  text: string;
  startMs: number;
  endMs: number;
  /** Only present when the source file really contains word timestamps. */
  words?: CaptionWord[];
  timing: TimingSource;
};

export type SceneTiming = {
  startSec: number;
  endSec: number;
  source: TimingSource;
};

export type TransitionKind =
  | "none"
  | "fade"
  | "slide-up"
  | "slide-left"
  | "slide-right"
  | "wipe";

export type TransitionSpec = {
  kind: TransitionKind;
  durationInFrames?: number;
};

export type SceneDefinition = {
  id: string;
  name: string;
  /** Key looked up in the composition's scene registry. */
  type: string;
  /**
   * Narration segment id at which this scene starts (package mode), for narration without scene ids.
   * Ids only: the timestamps always come from the imported package.
   */
  startsAtSegment?: string;
  /** Planning duration, used when no timing or audio is available (counts as estimated). */
  durationSec?: number;
  /** Timing taken from narration metadata. */
  timing?: SceneTiming;
  /** Scene-specific audio file, relative to `public/`. */
  audioFile?: string;
  /** Subtitles for scene-specific audio; times are relative to the start of that audio. */
  captionsFile?: string;
  /** Silence before and after scene audio. */
  padStartSec?: number;
  padEndSec?: number;
  /** Transition into the NEXT scene. */
  transitionOut?: TransitionSpec;
  /** Free-form JSON data for the scene renderer. */
  data?: Record<string, unknown>;
};

export type NarrationConfig = {
  /** Complete narration (WAV or MP3), relative to `public/`. */
  file?: string;
  volume?: number;
  /** JSON scene manifest exported from the voice studio (see docs/NARRATION.md). */
  manifestFile?: string;
  /** Silence kept after the narration ends. */
  tailSec?: number;
  /**
   * Folder (relative to `public/`) of an imported narration package, e.g. "videos/csr-vs-ssr". It holds
   * `timing.json` (the narration contract) and the audio. Replaces `file` and `manifestFile`: scene
   * timing, captions and the composition length all come from it (docs/NARRATION_FORMAT.md).
   */
  package?: string;
  /** Visual lead-in before the narration starts (package mode). The whole narration timeline shifts by it. */
  introSec?: number;
  /** Extra outro after the tail (package mode). */
  outroSec?: number;
  /** Named visual events tied to narration segments (package mode). Read with `useNarrationEvent(name)`. */
  events?: Record<string, NarrationBinding>;
};

export type MusicConfig = {
  file: string;
  volume?: number;
  fadeInSec?: number;
  fadeOutSec?: number;
  /** Lower the music while narration is present. */
  duckUnderNarration?: boolean;
  loop?: boolean;
};

export type SoundEffectConfig = {
  file: string;
  atSec: number;
  volume?: number;
};

/**
 * Caption look.
 *  - "plain": no background, dark emerald text, emerald keywords (default).
 *  - "marker": plain, plus a tinted band behind keywords.
 *  - "pill": light, soft pill for busy scenes.
 *  - "dark": the original heavy dark pill, for scenes that genuinely need it.
 */
export type CaptionVariant = "plain" | "marker" | "pill" | "dark";

export type CaptionTrackConfig = {
  language: CaptionLanguage;
  variant?: CaptionVariant;
  /** Highlight the spoken word. Only takes effect for cues with real word timestamps. */
  wordHighlight?: boolean;
  /** Font size in px (default 48). */
  fontSize?: number;
  /** Weight of normal caption text (default 700). Highlighted terms are always heavier. */
  weight?: number;
  /** SRT, VTT or timing JSON, relative to `public/`. Format is inferred from the extension. */
  file?: string;
  /** Cues already on the composition timeline. */
  cues?: CaptionCue[];
  keywords?: string[];
  /** Split cues longer than this into shorter pages (timing becomes `estimated`). */
  maxCharsPerPage?: number;
  /** Distance from the bottom edge to the bottom of the caption, px. Default: the format's safe value. */
  bottom?: number;
  /** Maximum caption width, px. Default: the safe width. */
  maxWidth?: number;
  /** Never wrap inside a highlighted term ("Client-Side Rendering" stays on one line). */
  keepKeywordsTogether?: boolean;
};

/** What the Studio-only safe-area guide draws when a video has its own layout (never rendered). */
export type LayoutGuide = {
  safeArea: { top: number; bottom: number; left: number; right: number };
  zones: { label: string; color: string; rect: { x: number; y: number; width: number; height: number } }[];
};

export type VideoConfig = {
  /** Overrides the default bands of the safe-area guide (`showSafeArea` in the props panel). */
  guide?: LayoutGuide;
  id: string;
  title: string;
  description: string;
  width: number;
  height: number;
  fps: number;
  /** Force a duration. Leave undefined to derive it from audio and scene timing. */
  durationInFrames?: number;
  narration?: NarrationConfig;
  scenes: SceneDefinition[];
  captions?: CaptionTrackConfig;
  theme: Theme;
  music?: MusicConfig;
  soundEffects?: SoundEffectConfig[];
  /** File name (without folders) written to `out/`. */
  outputFileName: string;
  /** Default transition between scenes when a scene does not set one. */
  defaultTransition?: TransitionSpec;
  showProgress?: boolean;
};

export type AudioStatus = "actual" | "awaiting" | "silent";

export type ResolvedScene = SceneDefinition & {
  startSec: number;
  endSec: number;
  timingSource: TimingSource;
  /** Frame at which the scene starts on the global timeline. */
  fromFrame: number;
  /** Duration of the scene's slot (without transition overlap). */
  slotFrames: number;
  /** Duration inside TransitionSeries (slot + outgoing transition). */
  sequenceFrames: number;
  /** Outgoing transition frames. */
  transitionFrames: number;
  audioDurationSec?: number;
};

export type ResolvedVideo = {
  scenes: ResolvedScene[];
  durationInFrames: number;
  cues: CaptionCue[];
  audioStatus: AudioStatus;
  narrationDurationSec?: number;
  /** Narration package timeline in frames (package mode only). */
  narration?: NarrationTimeline;
  /** Optional music / effects are only played when the file really exists. */
  musicAvailable: boolean;
  soundEffectsAvailable: boolean[];
  warnings: string[];
};

export type TechVideoProps = {
  config: VideoConfig;
  /** Filled in by `calculateMetadata`. When absent the component resolves synchronously. */
  resolved?: ResolvedVideo;
  /** Studio only: draw the safe-zone guides. Never drawn in renders. Toggle it in the props panel. */
  showSafeArea?: boolean;
  /** Which presenter this video shows: "personal" (default), "anime" placeholder, or "none". Editable in Studio. */
  presenter?: "personal" | "anime" | "none";
};

export type SceneComponentProps = {
  scene: ResolvedScene;
  config: VideoConfig;
};

export type SceneRegistry = Record<string, React.ComponentType<SceneComponentProps>>;
