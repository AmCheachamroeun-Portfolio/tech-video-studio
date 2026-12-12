// CSR vs SSR production video: continuity rules, story timing, captions and layout.
// Uses SYNTHETIC timing and text. The real private package is checked too, but only when it is present
// on this machine (it is git-ignored), and nothing from it is printed.
// Run: npm run test:csr
import assert from "node:assert/strict";
import { existsSync, readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { presenterBox } from "../src/components/presenter/Presenter";
import { pagesToCues, type CaptionPagesDoc } from "../src/compositions/csrVsSsr/captionPages";
import { csrVsSsrConfig, NARRATION_FOLDER, SECTION_IDS } from "../src/compositions/csrVsSsr/config";
import * as geo from "../src/compositions/csrVsSsr/geometry";
import { presenterAppearances } from "../src/compositions/csrVsSsr/presenterTrack";
import { anchorsFrom, planEvents, SEGMENT_IDS, type Anchors } from "../src/compositions/csrVsSsr/timeline";
import { PORTRAIT } from "../src/config/formats";
import { PERSONAL_IMAGE_SIZE, PERSONAL_POSES } from "../src/config/presenters";
import { CAPTION_LINE, EXPLAINER_BANDS, EXPLAINER_SAFE_AREA, SPACE } from "../src/config/spacing";
import { msToFrames, msToFramesCeil } from "../src/lib/frames";
import { contains, findOverlaps, rect, safeRect, type Rect } from "../src/lib/layout";
import { validateNarrationDocument } from "../src/lib/narration";
import { wavDurationMs } from "../src/lib/narration/audioProbe";

let passed = 0;
let skipped = 0;
const test = (name: string, fn: () => void) => {
  fn();
  passed++;
  console.log(`  ok  ${name}`);
};

const FPS = 30;

/** 25 phrases of about the length of the approved narration. */
const syntheticAnchors = (): Anchors => {
  let cursor = 0;
  const segments = SEGMENT_IDS.map((id, i) => {
    const length = 210 + (i % 5) * 30;
    const s = { id, from: cursor, to: cursor + length };
    cursor += length + 14;
    return s;
  });
  return anchorsFrom({ narration: { segments } as never, cues: [], durationInFrames: cursor + 36 }, FPS);
};

const checkEvents = (a: Anchors) => {
  const events = planEvents(a);
  let storyCursor = -Infinity;
  for (const [group, values] of Object.entries(events)) {
    if (typeof values === "number") {
      continue;
    }
    let last = -Infinity;
    for (const [name, value] of Object.entries(values as Record<string, number | number[]>)) {
      for (const frame of [value].flat()) {
        assert.ok(Number.isFinite(frame) && frame >= 0 && frame < events.total, `${group}.${name} is inside the video`);
        assert.ok(frame >= last, `${group}.${name} does not come before the step it follows`);
        last = frame;
      }
    }
    const first = [Object.values(values)[0]].flat()[0] as number;
    assert.ok(first >= storyCursor - 60, `${group} starts after the previous idea`);
    storyCursor = first;
  }
  assert.ok(events.csr.cardFrames > events.csr.json, "CSR cards are built only after the JSON arrives");
  assert.ok(events.ssr.visible > events.ssr.send, "SSR content appears only after the HTML is sent");
  assert.ok(events.hydration.click > events.hydration.arrive, "the button works only after JavaScript arrives");
  assert.ok(events.total - events.takeaway.choose < 10 * FPS, "no long static outro");
  return events;
};

console.log("CSR vs SSR tests");

test("composition is registered as 1080x1920 at 30 fps", () => {
  const root = readFileSync("src/Root.tsx", "utf8");
  const block = root.slice(root.indexOf('id="CSRvsSSR"'), root.indexOf("calculateCsrVsSsrMetadata}"));
  assert.ok(block.length > 0, "CSRvsSSR is in Root.tsx");
  assert.match(block, /width=\{1080\}/);
  assert.match(block, /height=\{1920\}/);
  assert.match(block, /fps=\{30\}/);
  assert.equal(csrVsSsrConfig.fps, FPS);
  assert.equal(SECTION_IDS.length, 6);
});

test("continuous storytelling: no progress, chapter or counter UI", () => {
  assert.equal(csrVsSsrConfig.showProgress, false);
  assert.equal(csrVsSsrConfig.defaultTransition?.kind, "none");
  assert.ok(csrVsSsrConfig.scenes.every((s) => !s.transitionOut || s.transitionOut.kind === "none"));
  const dirs = ["src/compositions/csrVsSsr", "src/compositions/csrVsSsr/stage", "src/components/web"];
  for (const dir of dirs) {
    for (const file of readdirSync(dir).filter((f) => /\.tsx?$/.test(f))) {
      const source = readFileSync(join(dir, file), "utf8");
      assert.doesNotMatch(source, /ProgressIndicator|ProgressBar|ProcessingLanes|TransitionSeries/, `${file} uses no progress or slide components`);
    }
  }
});

test("story events are ordered and inside the video (synthetic timing)", () => {
  checkEvents(syntheticAnchors());
});

test("caption pages keep the exact text and cover each block without gaps", () => {
  const cues = [{ id: "p001", text: "មួយ។ ពីរ SSR។", startMs: 0, endMs: 4000, timing: "actual" as const }];
  const doc = {
    projectId: "synthetic",
    pages: [
      { segmentId: "p001", text: "មួយ។", startMs: 0, endMs: 1800 },
      { segmentId: "p001", text: "ពីរ SSR។", startMs: 1800, endMs: 4000 },
    ],
  } as unknown as CaptionPagesDoc;
  const out = pagesToCues(cues, doc, 0);
  assert.deepEqual(out.map((c) => c.id), ["p001#0", "p001#1"]);
  assert.throws(() => pagesToCues(cues, { ...doc, pages: [doc.pages[0]] }, 0), "dropping text is refused");
  assert.throws(() => pagesToCues(cues, { ...doc, pages: [doc.pages[0], { ...doc.pages[1], startMs: 1900 }] }, 0), "a gap is refused");
});

const SAFE = safeRect({ ...PORTRAIT, safeArea: { ...EXPLAINER_SAFE_AREA } });
const asRect = (id: string, b: { x: number; y: number; w: number; h: number }): Rect => rect(id, b.x, b.y, b.w, b.h);
const many = (set: Record<string, { x: number; y: number; w: number; h: number }>) => Object.entries(set).map(([id, b]) => asRect(id, b));

const { BROWSER: B, SERVER_ROW, SSR_ROW, TAKE_SERVER, MINI } = geo;
const layouts: Record<string, Rect[]> = {
  hook: many({ left: B.hookLeft, right: B.hookRight }),
  csr: many({ browser: B.csr, ...SERVER_ROW }),
  ssr: many({ browser: B.ssr, ...SSR_ROW }),
  hydration: many({ browser: B.hydration }),
  compare: [
    ...many({ csr: B.compareLeft, ssr: B.compareRight }),
    ...geo.COLUMNS.map((c, i) => rect(`steps${i}`, c.x, geo.COMPARE_STEPS.y, c.width, 5 * geo.COMPARE_STEPS.rowHeight - SPACE.step)),
  ],
  usesCsr: many({ dashboard: MINI.dashboard, internal: MINI.internal, tasks: MINI.tasks }),
  usesBoth: many({ a: MINI.csrRow[0], b: MINI.csrRow[1], c: MINI.csrRow[2], shop: MINI.shop, news: MINI.news, pages: MINI.pages }),
  combine: many({ browser: B.combine }),
  takeaway: many({ csr: B.takeLeft, ssr: B.takeRight, serverCsr: TAKE_SERVER.left, serverSsr: TAKE_SERVER.right }),
};

/** Layouts that play under a four-line caption (hook, performance, SSR examples). */
const TALL_CAPTION = new Set(["hook", "compare", "usesBoth"]);
const floor = (layout: string) => (TALL_CAPTION.has(layout) ? geo.STAGE_BOTTOM_TALL : geo.STAGE_BOTTOM);

test("spacing tokens: columns, step rows, caption region and bottom safe area", () => {
  const [left, right] = geo.COLUMNS;
  const between = right.x - (left.x + left.width);
  assert.ok(between >= 24 && between <= 32, "comparison columns are 24 to 32 px apart");
  assert.ok(SPACE.step >= 12 && SPACE.step <= 16, "step rows are 12 to 16 px apart");
  assert.ok(EXPLAINER_SAFE_AREA.bottom >= 240 && EXPLAINER_SAFE_AREA.bottom <= 300, "bottom safe area");
  assert.equal(csrVsSsrConfig.captions?.bottom, EXPLAINER_SAFE_AREA.bottom);
  for (const lines of [3, 4]) {
    const top = EXPLAINER_BANDS.captionBottom - lines * CAPTION_LINE;
    const lowest = lines === 4 ? geo.STAGE_BOTTOM_TALL : geo.STAGE_BOTTOM;
    assert.ok(top - lowest >= 64 && top - lowest <= 96, `${lines}-line captions keep clear of the pictures`);
  }
});

test("every layout stays in the safe area, below the title, above the captions, without overlaps", () => {
  for (const [name, rects] of Object.entries(layouts)) {
    for (const r of rects) {
      assert.ok(contains(SAFE, r), `${name}/${r.id} is inside the safe area`);
      assert.ok(r.y - EXPLAINER_BANDS.titleBottom >= SPACE.titleToContent, `${name}/${r.id} leaves room under the title`);
      assert.ok(r.y + r.height <= floor(name), `${name}/${r.id} stays above the caption region`);
    }
    assert.deepEqual(findOverlaps(rects), [], `${name} has no overlapping elements`);
  }
});

test("the presenter never covers the pictures", () => {
  const e = planEvents(syntheticAnchors());
  const size = presenterBox("left", geo.PRESENTER_SCALE, PERSONAL_IMAGE_SIZE.width / PERSONAL_IMAGE_SIZE.height);
  // Transparent margins of the approved pose files: the picture itself starts about 12 px down.
  const MARGIN_TOP = 12;
  const behind: Record<string, string[]> = {
    hook: ["hook"],
    hydration: ["hydration"],
    misconception: [],
    choose: [],
    closing: ["combine", "takeaway"],
  };
  const appearances = presenterAppearances(e);
  assert.deepEqual(appearances.map((a) => a.id), Object.keys(behind));
  for (const a of appearances) {
    const who = rect("presenter", a.anchor.x - size.width / 2, a.anchor.y - size.height + MARGIN_TOP, size.width, size.height - MARGIN_TOP);
    assert.ok(contains(SAFE, who), `${a.id}: presenter is inside the safe area`);
    assert.ok(who.y + who.height <= (a.id === "hook" ? geo.STAGE_BOTTOM_TALL : geo.STAGE_BOTTOM), `${a.id}: presenter stays above the captions`);
    for (const layout of behind[a.id]) {
      for (const r of layouts[layout]) {
        assert.deepEqual(findOverlaps([who, r]), [], `${a.id}: presenter clear of ${layout}/${r.id}`);
      }
    }
    for (const key of a.timeline) {
      assert.ok(key.pose && PERSONAL_POSES.includes(key.pose), `${a.id}: ${key.pose} is an approved pose`);
    }
    assert.ok(a.exitAt === undefined || a.exitAt > a.enterAt + 24, `${a.id}: stays long enough to read as intentional`);
  }
  for (let i = 1; i < appearances.length; i++) {
    const previous = appearances[i - 1];
    assert.ok((previous.exitAt ?? Infinity) + 18 <= appearances[i].enterAt + 1, "one presenter at a time");
  }
});

const PACKAGE = `public/${NARRATION_FOLDER}`;
if (existsSync(join(PACKAGE, "timing.json"))) {
  const timing = JSON.parse(readFileSync(join(PACKAGE, "timing.json"), "utf8"));
  test("private package: passes the narration schema and has the expected shape", () => {
    const result = validateNarrationDocument(timing);
    assert.deepEqual(result.issues.filter((i) => i.severity === "error"), []);
    assert.equal(timing.segments.length, 25);
    assert.deepEqual(timing.segments.map((s: { id: string }) => s.id), SEGMENT_IDS);
    assert.deepEqual([...new Set(timing.segments.map((s: { sceneId: string }) => s.sceneId))], [...SECTION_IDS]);
  });
  if (existsSync(join(PACKAGE, "caption-pages.json"))) {
    test("private package: caption pages and story timing agree with the real narration", () => {
      const doc = JSON.parse(readFileSync(join(PACKAGE, "caption-pages.json"), "utf8")) as CaptionPagesDoc;
      const blocks = timing.segments.map((s: { id: string; text: string; captionText?: string; startMs: number; endMs: number }) => ({ id: s.id, text: s.captionText ?? s.text, startMs: s.startMs, endMs: s.endMs, timing: "actual" as const }));
      const cues = pagesToCues(blocks, doc, 0);
      const segments = timing.segments.map((s: { id: string; startMs: number; endMs: number }) => ({ id: s.id, from: msToFrames(s.startMs, FPS), to: msToFrames(s.endMs, FPS) }));
      const durationMs = wavDurationMs(readFileSync(join(PACKAGE, timing.audio.file)));
      assert.equal(durationMs, timing.audio.durationMs);
      assert.ok(durationMs !== null);
      const total = msToFramesCeil(durationMs + (csrVsSsrConfig.narration?.tailSec ?? 0) * 1000, FPS);
      assert.equal(total, 6367, "V2 WAV plus the approved ending hold");
      const events = checkEvents(anchorsFrom({ narration: { segments } as never, cues, durationInFrames: total }, FPS));
      assert.ok(events.takeaway.choose + 18 < segments.at(-1)!.to, "final takeaway settles before speech ends");
      console.log(`      (${cues.length} caption pages, ${total} frames)`);
    });
  }
} else {
  skipped += 2;
  console.log("  skip  private narration package not present");
}

console.log(`${passed} passed, ${skipped} skipped`);
