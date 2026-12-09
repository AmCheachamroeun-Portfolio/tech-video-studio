import { PORTRAIT } from "../../config/formats";
import { lightTheme } from "../../config/theme";
import type { VideoConfig } from "../../types/video";

/**
 * Demo timing is a fixed design timing (no narration), so every scene uses `durationSec`.
 * With a real narration, add `narration.file` and a `manifestFile`, or give scenes `timing`.
 * 2.5 + 6.5 + 3.5 + 2.5 = 15 s. Transitions overlap inside each slot, so the total stays 15 s.
 */
const f = (localFrame: number, sceneStartFrame: number) =>
  Math.round(((sceneStartFrame + localFrame) / PORTRAIT.fps) * 1000);

export const demoConfig: VideoConfig = {
  id: "tech-studio-demo",
  title: "Tech Studio Demo",
  description: "Silent demonstration of the reusable animation foundation: API request flow, comparison, takeaway.",
  width: PORTRAIT.width,
  height: PORTRAIT.height,
  fps: PORTRAIT.fps,
  /** V1 keeps the original off-white / blue look so it can be compared with TechStudioDemoV2. */
  theme: lightTheme,
  outputFileName: "tech-studio-demo.mp4",
  showProgress: true,
  defaultTransition: { kind: "fade", durationInFrames: 12 },
  scenes: [
    { id: "title", name: "Title", type: "title", durationSec: 2.5, transitionOut: { kind: "slide-up", durationInFrames: 14 } },
    { id: "flow", name: "API request flow", type: "flow", durationSec: 6.5, transitionOut: { kind: "slide-left", durationInFrames: 14 } },
    { id: "compare", name: "REST vs gRPC", type: "compare", durationSec: 3.5, transitionOut: { kind: "fade", durationInFrames: 12 } },
    { id: "takeaway", name: "Takeaway", type: "takeaway", durationSec: 2.5 },
  ],
  captions: {
    language: "mixed",
    variant: "dark",
    fontSize: 50,
    keywords: ["HTTP request", "SQL", "JSON", "REST", "gRPC", "Protobuf", "Request", "Response"],
    // Inline cues. They are `estimated` because there is no narration to measure them against.
    cues: [
      { id: "c1", text: "Client ផ្ញើ HTTP request ទៅ Server", startMs: f(8, 75), endMs: f(46, 75), timing: "estimated" },
      { id: "c2", text: "Server ប្រើ SQL ដើម្បីស្នើទិន្នន័យពី Database", startMs: f(50, 75), endMs: f(100, 75), timing: "estimated" },
      { id: "c3", text: "Database ត្រឡប់ទិន្នន័យមកវិញ", startMs: f(104, 75), endMs: f(130, 75), timing: "estimated" },
      { id: "c4", text: "Server ឆ្លើយតបជា JSON ទៅ Client", startMs: f(134, 75), endMs: f(186, 75), timing: "estimated" },
      { id: "c5", text: "REST uses JSON over HTTP, gRPC uses Protobuf", startMs: f(14, 270), endMs: f(96, 270), timing: "estimated" },
      { id: "c6", text: "Request ចូល · Response ចេញ", startMs: f(18, 375), endMs: f(66, 375), timing: "estimated" },
    ],
  },
};
