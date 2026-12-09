import { PORTRAIT } from "../../config/formats";
import { mintEmeraldTheme } from "../../config/theme";
import { secs } from "../../lib/pacing";
import type { CaptionCue, VideoConfig } from "../../types/video";

/**
 * TechStudioDemoV2 — "How an API Works". Silent: no narration is configured, so every time here is
 * a design timing (`estimated`). With a real narration, set `narration.file` and a scene manifest and
 * the scenes and captions follow the audio instead (see docs/NARRATION.md).
 *
 * Slots (s): hook 5.0 · request 8.0 · process 8.0 · data 7.5 · response 8.5 · takeaway 7.0 = 44.0 s.
 * Transitions (0.6 s) overlap inside each slot, so the total stays 44 s.
 */
const TRANSITION = secs(0.6);

const slots = { hook: 150, request: 240, process: 240, data: 225, response: 255, takeaway: 210 } as const;
const start = {
  hook: 0,
  request: slots.hook,
  process: slots.hook + slots.request,
  data: slots.hook + slots.request + slots.process,
  response: slots.hook + slots.request + slots.process + slots.data,
  takeaway: slots.hook + slots.request + slots.process + slots.data + slots.response,
} as const;

const cue = (id: string, sceneStart: number, fromLocal: number, toLocal: number, text: string): CaptionCue => ({
  id,
  text,
  startMs: Math.round(((sceneStart + fromLocal) / PORTRAIT.fps) * 1000),
  endMs: Math.round(((sceneStart + toLocal) / PORTRAIT.fps) * 1000),
  timing: "estimated",
});

/** Sample Khmer explanations with English technical terms. Khmer wording should be reviewed by a native speaker. */
export const demoV2Cues: CaptionCue[] = [
  cue("c01", start.hook, 28, 140, "កម្មវិធីទទួលបានទិន្នន័យពី Server យ៉ាងដូចម្តេច?"),
  cue("c02", start.request, 30, 110, "Client ផ្ញើ request ទៅ Server"),
  cue("c03", start.request, 118, 226, "GET /users មានន័យថា សុំបញ្ជីអ្នកប្រើ"),
  cue("c04", start.process, 24, 108, "Server ពិនិត្យ និងដំណើរការ request"),
  cue("c05", start.process, 116, 226, "បន្ទាប់មក Server សួរ Database ដោយប្រើ SQL"),
  cue("c06", start.data, 20, 100, "Database ត្រឡប់ទិន្នន័យជា rows"),
  cue("c07", start.data, 112, 214, "Server បម្លែង rows ទៅជា JSON"),
  cue("c08", start.response, 24, 100, "Server ឆ្លើយតបជាមួយ 200 OK"),
  cue("c09", start.response, 112, 244, "Browser បង្ហាញ Ada, Linus និង Grace"),
  cue("c10", start.takeaway, 26, 96, "Request → Process → Response"),
  cue("c11", start.takeaway, 108, 198, "សំណើមួយចូល ការឆ្លើយតបមួយចេញ"),
];

export const demoV2Config: VideoConfig = {
  id: "tech-studio-demo-v2",
  title: "How an API Works (Demo V2)",
  description: "Foundation V2 demo: Mint & Emerald theme, safe-zone layout, clean captions, illustrated presenter. Silent.",
  width: PORTRAIT.width,
  height: PORTRAIT.height,
  fps: PORTRAIT.fps,
  theme: mintEmeraldTheme,
  outputFileName: "tech-studio-demo-v2.mp4",
  showProgress: true,
  defaultTransition: { kind: "fade", durationInFrames: TRANSITION },
  scenes: [
    { id: "hook", name: "Hook", type: "hook", durationSec: slots.hook / 30, transitionOut: { kind: "fade", durationInFrames: TRANSITION } },
    { id: "request", name: "Client request", type: "request", durationSec: slots.request / 30, transitionOut: { kind: "fade", durationInFrames: TRANSITION } },
    { id: "process", name: "Server processing", type: "process", durationSec: slots.process / 30, transitionOut: { kind: "fade", durationInFrames: TRANSITION } },
    { id: "data", name: "Database response", type: "data", durationSec: slots.data / 30, transitionOut: { kind: "fade", durationInFrames: TRANSITION } },
    { id: "response", name: "Client response", type: "response", durationSec: slots.response / 30, transitionOut: { kind: "fade", durationInFrames: TRANSITION } },
    { id: "takeaway", name: "Takeaway", type: "takeaway", durationSec: slots.takeaway / 30 },
  ],
  captions: {
    language: "mixed",
    variant: "plain",
    fontSize: 48,
    keywords: ["GET /users", "request", "Request", "Process", "Response", "SQL", "Database", "rows", "JSON", "200 OK"],
    cues: demoV2Cues,
  },
};

export const demoV2SceneStarts = start;
