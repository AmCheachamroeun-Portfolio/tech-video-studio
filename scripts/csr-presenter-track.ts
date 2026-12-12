// Writes the presenter's position, opacity and pose for every frame of CSRvsSSR, from the same pure
// function the on-screen component uses. For scripts/composite-presenter.py (see docs/CSR_VS_SSR.md).
// Contains no photos and no narration text.
// Usage: npm run presenter:csr:track            (needs the active private CSRvsSSR package)
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { PHOTO_FADE_START, presenterFrameState } from "../src/components/presenter/Presenter";
import { pagesToCues, type CaptionPagesDoc } from "../src/compositions/csrVsSsr/captionPages";
import { csrVsSsrConfig, NARRATION_FOLDER } from "../src/compositions/csrVsSsr/config";
import { PRESENTER_SCALE } from "../src/compositions/csrVsSsr/geometry";
import { presenterAppearances } from "../src/compositions/csrVsSsr/presenterTrack";
import { anchorsFrom, planEvents } from "../src/compositions/csrVsSsr/timeline";
import { PERSONAL_IMAGE_SIZE } from "../src/config/presenters";
import { msToFrames, msToFramesCeil } from "../src/lib/frames";

const folder = `public/${NARRATION_FOLDER}`;
const timing = JSON.parse(readFileSync(`${folder}/timing.json`, "utf8"));
const pages = JSON.parse(readFileSync(`${folder}/caption-pages.json`, "utf8")) as CaptionPagesDoc;
const fps = csrVsSsrConfig.fps;
const segments = timing.segments.map((s: { id: string; startMs: number; endMs: number }) => ({ id: s.id, from: msToFrames(s.startMs, fps), to: msToFrames(s.endMs, fps) }));
const cues = pagesToCues(
  timing.segments.map((s: { id: string; text: string; captionText?: string; startMs: number; endMs: number }) => ({ id: s.id, text: s.captionText ?? s.text, startMs: s.startMs, endMs: s.endMs, timing: "actual" as const })),
  pages,
  0,
);
const total = Number(process.argv[2] ?? msToFramesCeil(timing.audio.durationMs + (csrVsSsrConfig.narration?.tailSec ?? 0) * 1000, fps));
const events = planEvents(anchorsFrom({ narration: { segments } as never, cues, durationInFrames: total }, fps));
const aspect = PERSONAL_IMAGE_SIZE.width / PERSONAL_IMAGE_SIZE.height;
const appearances = presenterAppearances(events);

const frames = Array.from({ length: total }, (_, frame) =>
  appearances.flatMap((a) => {
    const state = presenterFrameState({ side: a.side, scale: PRESENTER_SCALE, anchor: a.anchor, enterAt: a.enterAt, exitAt: a.exitAt, timeline: a.timeline }, frame, fps, aspect, true);
    return state ? [state] : [];
  }),
);

mkdirSync("out", { recursive: true });
writeFileSync("out/csr-v2-presenter-track.json", JSON.stringify({ fps, total, fadeStart: PHOTO_FADE_START, frames }));
console.log(`out/csr-v2-presenter-track.json: ${total} frames, presenter visible on ${frames.filter((f) => f.length).length}`);
