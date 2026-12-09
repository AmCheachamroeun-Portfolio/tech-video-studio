import { PORTRAIT } from "../../config/formats";
import { mintEmeraldTheme } from "../../config/theme";
import { secs } from "../../lib/pacing";
import type { NarrationBinding } from "../../lib/narration/timeline";
import type { ReactionRule } from "../../components/presenter/narrationPlan";
import type { VideoConfig } from "../../types/video";

/**
 * NarrationFixture — a SYNTHETIC test video for the narration pipeline (not Demo V3, not a real topic).
 * It reads the package `public/videos/fixture-narration` (generate it with `npm run narration:fixture`).
 * The audio is test tones and the timestamps are made up; the video says so on screen.
 *
 * The scene durations below are only used while the package is missing (silent preview). With the
 * package present, scene boundaries, captions and the total length come from `timing.json`.
 */
const TRANSITION = secs(0.6);

/** Visual events tied to narration segments. Segment ids come from the fixture's timing.json. */
export const fixtureEvents = {
  showClient: { segment: "002", word: "Client" },
  showServer: { segment: "002", word: "Server" },
  sendRequest: { segment: "002", word: "request" },
  askBrowser: { segment: "003" },
  serverWorks: { segment: "004" },
  sendResponse: { segment: "005", word: "Response" },
  closing: { segment: "006" },
} satisfies Record<string, NarrationBinding>;

export const FIXTURE_PACKAGE = "videos/fixture-narration";

export const fixtureConfig: VideoConfig = {
  id: "narration-fixture",
  title: "Narration pipeline fixture (SYNTHETIC)",
  description: "Synthetic test video for the narration contract: test tones, made-up timing. Not real narration.",
  width: PORTRAIT.width,
  height: PORTRAIT.height,
  fps: PORTRAIT.fps,
  theme: mintEmeraldTheme,
  outputFileName: "narration-fixture.mp4",
  showProgress: true,
  defaultTransition: { kind: "fade", durationInFrames: TRANSITION },
  scenes: [
    { id: "intro", name: "Intro", type: "intro", durationSec: 7.4, transitionOut: { kind: "fade", durationInFrames: TRANSITION } },
    { id: "client", name: "Client", type: "client", durationSec: 4.6, transitionOut: { kind: "fade", durationInFrames: TRANSITION } },
    { id: "server", name: "Server", type: "server", durationSec: 7.4, transitionOut: { kind: "fade", durationInFrames: TRANSITION } },
    { id: "wrap", name: "Wrap", type: "wrap", durationSec: 3.1 },
  ],
  narration: { package: FIXTURE_PACKAGE, tailSec: 0.8, events: fixtureEvents },
  captions: {
    language: "mixed",
    variant: "plain",
    fontSize: 48,
    keywords: ["Client", "Server", "request", "Request", "Response", "Browser"],
  },
};

/** Presenter reactions by narration segment (not by frame number): they follow the audio. */
export const fixtureReactions: ReactionRule[] = [
  { segment: "001", pose: "thinking" },
  { segment: "003", pose: "explaining" },
  { segment: "004", pointAt: { x: 790, y: 600 } },
  { segment: "006", pose: "confident" },
];
