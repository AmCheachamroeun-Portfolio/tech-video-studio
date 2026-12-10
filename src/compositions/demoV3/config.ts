import type { ReactionRule } from "../../components/presenter/narrationPlan";
import { PORTRAIT } from "../../config/formats";
import { mintEmeraldTheme } from "../../config/theme";
import type { VideoConfig } from "../../types/video";

/**
 * TechStudioDemoV3 — "How an API Works", narrated.
 *
 * This file is the storyboard: what each narration segment shows. It holds segment IDS only; every
 * timestamp, the video length and the captions come from the imported package:
 *
 *   npm run narration:import -- narration/tech-studio-demo-v3-2.zip --id tech-studio-demo-v3 --out public/private
 *
 * public/private/ is git-ignored (personal cloned voice). Without it the video is a silent preview.
 */
export const NARRATION_FOLDER = "private/tech-studio-demo-v3";

/**
 * Where inside a spoken phrase each visual starts, as a fraction of the phrase (0 = phrase start).
 * APPROXIMATE on purpose: the package has phrase timing only, no word timing.
 */
export const CUES = {
  question: 0.55,
  requestLane: 0.12,
  requestSend: 0.42,
  query: 0.14,
  rows: 0.56,
  json: 0,
  responseSend: 0.3,
  /** Final recap: client → server → database → server → client. */
  loop: [0.06, 0.22, 0.38, 0.54],
  apiTakeaway: 0.3,
} as const;

export const USERS = [
  { id: 1, name: "Ada" },
  { id: 2, name: "Linus" },
  { id: 3, name: "Grace" },
];

/** Compact on purpose: it has to be readable on a phone. */
export const JSON_LINES = ["[", ' {"id":1,"name":"Ada"},', ' {"id":2,"name":"Linus"},', ' {"id":3,"name":"Grace"}', "]"];

/** Presenter reactions by narration segment. Changes closer than 1.5 s are dropped by the planner. */
export const REACTIONS: ReactionRule[] = [
  { segment: "p001", pose: "thinking" },
  { segment: "p002", pointAt: { x: 690, y: 540 } },
  { segment: "p003", pose: "explaining" },
  { segment: "p004", offsetMs: 1600, pointAt: { x: 690, y: 540 } },
  { segment: "p005", pose: "confident" },
];

export const PRESENTER = {
  side: "left" as const,
  scale: 0.92,
  visible: true,
  /** Entrance frame (negative = already arriving on the first frame). */
  enterAt: -6,
};

const headline = (id: string, name: string, startsAtSegment: string, data: Record<string, unknown>) => ({
  id,
  name,
  type: "headline",
  startsAtSegment,
  /** Only used for the silent preview when the narration package is missing. */
  durationSec: 4,
  transitionOut: { kind: "none" as const },
  data,
});

export const demoV3Config: VideoConfig = {
  id: "tech-studio-demo-v3",
  title: "How an API Works (Demo V3)",
  description: "Narrated Khmer explainer with English technical terms, driven by an imported narration package.",
  width: PORTRAIT.width,
  height: PORTRAIT.height,
  fps: PORTRAIT.fps,
  theme: mintEmeraldTheme,
  outputFileName: "tech-studio-demo-v3.mp4",
  showProgress: true,
  narration: { package: NARRATION_FOLDER, introSec: 0, tailSec: 1.2 },
  scenes: [
    headline("hook", "Hook", "p001", { title: "How an API Works", sub: "Client · API · Server", keywords: ["API"], size: 72, delay: -14 }),
    headline("request", "Client request", "p002", { title: "Client sends a request", sub: "GET /users", keywords: ["request"] }),
    headline("process", "Server and database", "p003", { title: "Server gets the data", sub: "from the Database", keywords: ["data"] }),
    headline("response", "Server response", "p004", { title: "Server sends a response", sub: "200 OK + JSON", keywords: ["response"] }),
    headline("takeaway", "Takeaway", "p005", { title: "API = a defined interface", sub: "so systems can talk to each other", keywords: ["API"], hold: true }),
  ],
  captions: {
    language: "mixed",
    variant: "plain",
    fontSize: 48,
    keywords: ["API", "Website", "Client", "Request", "Server", "Database", "Response"],
  },
};
