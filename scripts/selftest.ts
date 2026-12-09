// Logic self-test for timing, subtitle import and audio resolution. No browser needed.
// Run: npm run test:logic
import assert from "node:assert/strict";
import { PORTRAIT } from "../src/config/formats";
import { defaultTheme, lightTheme, mintEmeraldTheme } from "../src/config/theme";
import { demoV2Config, demoV2Cues, demoV2SceneStarts } from "../src/compositions/demoV2/config";
import { GEO, layoutOverlaps, rects, sceneLayouts } from "../src/compositions/demoV2/geometry";
import { fitsTwoLines } from "../src/lib/captionFit";
import { browserHeightFor, contains, findOverlaps, safeRect, STAGE, USER_LIST } from "../src/lib/layout";
import { DUR, inRange, PACING } from "../src/lib/pacing";
import { poseToward, resolveAvailablePose, resolvePose, resolvePoseFile } from "../src/components/presenter/poses";
import { presenterBox } from "../src/components/presenter/Presenter";
import { PERSONAL_IMAGE_SIZE, PERSONAL_MIRRORS, PERSONAL_POSES, defaultPresenterKind, presenterAssets, resolvePresenterAssets } from "../src/config/presenters";
import { FIRST_HALF, PRESENTER_CLEARANCE, PRESENTER_SCALE, PRESENTER_SIDES, PRESENTER_WINDOWS, SECOND_HALF } from "../src/compositions/demoV2/presenterPlan";
import { TABLE_HEAD_HEIGHT, TABLE_ROW_HEIGHT, TABLE_TITLE_HEIGHT, dataTableHeight, jsonCardHeight, JSON_LINE_HEIGHT } from "../src/components/diagrams/data";
import { paginateCues, parseSrtCues, parseTimingJson, parseVttCues } from "../src/lib/captions";
import { buildResolvedVideo } from "../src/lib/resolve";
import { seriesDuration } from "../src/lib/timing";
import { hasKhmer, splitByKeywords, splitTokens } from "../src/lib/text";
import type { VideoConfig } from "../src/types/video";

let passed = 0;
const test = (name: string, fn: () => void) => {
  fn();
  passed += 1;
  console.log(`  ok  ${name}`);
};

const base: VideoConfig = {
  id: "t",
  title: "t",
  description: "",
  width: 1080,
  height: 1920,
  fps: 30,
  theme: defaultTheme,
  outputFileName: "t.mp4",
  scenes: [
    { id: "a", name: "A", type: "x", durationSec: 3, transitionOut: { kind: "fade", durationInFrames: 12 } },
    { id: "b", name: "B", type: "x", durationSec: 4, transitionOut: { kind: "slide-up", durationInFrames: 15 } },
    { id: "c", name: "C", type: "x", durationSec: 5 },
  ],
};
const noInput = {
  narrationDurationSec: null,
  narrationMissing: false,
  manifest: null,
  sceneAudio: {},
  trackCues: [],
  sceneCues: {},
  musicAvailable: false,
  soundEffectsAvailable: [],
  warnings: [],
};

test("estimated scenes: slots add up and transitions overlap correctly", () => {
  const r = buildResolvedVideo(base, noInput);
  assert.equal(r.durationInFrames, 360);
  assert.equal(seriesDuration(r.scenes), r.durationInFrames);
  assert.deepEqual(r.scenes.map((s) => s.fromFrame), [0, 90, 210]);
  assert.ok(r.scenes.every((s) => s.timingSource === "estimated"));
  assert.equal(r.audioStatus, "silent");
});

test("narration drives duration and scene starts (actual timing)", () => {
  const config: VideoConfig = { ...base, narration: { file: "videos/t/narration.wav", tailSec: 0.5 } };
  const r = buildResolvedVideo(config, {
    ...noInput,
    narrationDurationSec: 20.4,
    manifest: {
      timing: "actual",
      scenes: [
        { id: "a", startSec: 0, endSec: 4.2 },
        { id: "b", startSec: 4.2, endSec: 11.0 },
        { id: "c", startSec: 11.0, endSec: 20.4 },
      ],
    },
  });
  assert.equal(r.durationInFrames, Math.round((20.4 + 0.5) * 30));
  assert.equal(seriesDuration(r.scenes), r.durationInFrames);
  assert.deepEqual(r.scenes.map((s) => s.fromFrame), [0, 126, 330]);
  assert.ok(r.scenes.every((s) => s.timingSource === "actual"));
  assert.equal(r.audioStatus, "actual");
});

test("missing narration is reported as awaiting audio, never faked", () => {
  const config: VideoConfig = { ...base, narration: { file: "videos/t/narration.wav" } };
  const r = buildResolvedVideo(config, { ...noInput, narrationMissing: true });
  assert.equal(r.audioStatus, "awaiting");
  assert.equal(r.narrationDurationSec, undefined);
  assert.ok(r.scenes.every((s) => s.timingSource === "estimated"));
});

test("per-scene audio sets scene length from measured duration", () => {
  const config: VideoConfig = {
    ...base,
    scenes: base.scenes.map((s) => ({ ...s, audioFile: `videos/t/${s.id}.wav` })),
  };
  const r = buildResolvedVideo(config, { ...noInput, sceneAudio: { a: 2, b: 3, c: 4 } });
  assert.ok(r.scenes.every((s) => s.timingSource === "actual"));
  assert.equal(r.scenes[0].slotFrames, 78); // 0.2s lead-in + 2s audio + 0.4s tail
  assert.equal(r.scenes[1].fromFrame, 78);
  assert.equal(seriesDuration(r.scenes), r.durationInFrames);
});

test("transitions never exceed neighbouring slots", () => {
  const config: VideoConfig = {
    ...base,
    scenes: [
      { id: "a", name: "A", type: "x", durationSec: 0.2, transitionOut: { kind: "fade", durationInFrames: 40 } },
      { id: "b", name: "B", type: "x", durationSec: 0.3, transitionOut: { kind: "fade", durationInFrames: 40 } },
      { id: "c", name: "C", type: "x", durationSec: 2 },
    ],
  };
  const r = buildResolvedVideo(config, noInput);
  assert.equal(seriesDuration(r.scenes), r.durationInFrames);
  for (let i = 0; i < r.scenes.length - 1; i++) {
    assert.ok(r.scenes[i].transitionFrames <= r.scenes[i].slotFrames);
    assert.ok(r.scenes[i].transitionFrames <= r.scenes[i + 1].slotFrames);
  }
});

const SRT = `1
00:00:00,500 --> 00:00:02,000
Client ផ្ញើ HTTP request

2
00:00:02,100 --> 00:00:04,000
Server ឆ្លើយតបជា JSON
`;

test("SRT import keeps real timestamps and marks them actual", () => {
  const cues = parseSrtCues(SRT);
  assert.equal(cues.length, 2);
  assert.equal(cues[0].startMs, 500);
  assert.equal(cues[1].endMs, 4000);
  assert.equal(cues[0].timing, "actual");
  assert.equal(cues[0].words, undefined);
});

test("VTT import", () => {
  const cues = parseVttCues(`WEBVTT\n\n00:00:01.000 --> 00:00:03.500\nHello world\n`);
  assert.equal(cues.length, 1);
  assert.equal(cues[0].startMs, 1000);
  assert.equal(cues[0].endMs, 3500);
});

test("timing JSON keeps word timestamps only when they are valid", () => {
  const good = parseTimingJson({
    cues: [
      {
        text: "REST uses JSON",
        start: 1,
        end: 2.5,
        words: [
          { text: "REST ", start: 1, end: 1.5 },
          { text: "uses ", start: 1.5, end: 2 },
          { text: "JSON", start: 2, end: 2.5 },
        ],
      },
    ],
  });
  assert.equal(good[0].words?.length, 3);
  const bad = parseTimingJson([
    { text: "REST uses JSON", startMs: 1000, endMs: 2500, words: [{ text: "REST", start: 1 }, { text: "uses" }] },
  ]);
  assert.equal(bad[0].words, undefined, "incomplete word timing must be dropped, not invented");
  const estimated = parseTimingJson({ timing: "estimated", cues: [{ text: "x", start: 0, end: 1 }] });
  assert.equal(estimated[0].timing, "estimated");
});

test("pagination splits long cues on word boundaries and marks pages estimated", () => {
  const long = "Server ឆ្លើយតបជា JSON ទៅ Client ហើយ Client បង្ហាញទិន្នន័យនៅលើអេក្រង់ឲ្យអ្នកប្រើប្រាស់";
  const cues = paginateCues([{ id: "x", text: long, startMs: 0, endMs: 6000, timing: "actual" }], 28);
  assert.ok(cues.length > 1);
  assert.equal(cues[0].startMs, 0);
  assert.equal(cues[cues.length - 1].endMs, 6000);
  assert.ok(cues.every((c) => c.timing === "estimated" && c.words === undefined));
  for (let i = 1; i < cues.length; i++) {
    assert.equal(cues[i].startMs, cues[i - 1].endMs);
  }
  assert.equal(cues.map((c) => c.text).join("").replace(/\s/g, ""), long.replace(/\s/g, ""));
});

test("Khmer tokens are never split inside a character cluster", () => {
  const text = "ត្រឡប់ទិន្នន័យមកវិញ";
  assert.ok(hasKhmer(text));
  assert.equal(splitTokens(text).join(""), text);
  for (const token of splitTokens(text)) {
    assert.ok(!/^[ា-៓៝]/.test(token), `token "${token}" starts with a dependent vowel or sign`);
  }
});

test("keyword matching is whole-word and case-insensitive for Latin terms", () => {
  const parts = splitByKeywords("The json API, not JSONP", ["JSON", "API"]);
  assert.deepEqual(
    parts.filter((p) => p.keyword).map((p) => p.text),
    ["json", "API"],
  );
});

/* ───────────── Foundation V2 regression tests ───────────── */

const luminance = (hex: string): number => {
  const c = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
  return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
};
const contrast = (a: string, b: string): number => {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
};

test("Mint & Emerald tokens match the approved palette and the theme is the default", () => {
  const c = mintEmeraldTheme.colors;
  assert.equal(defaultTheme, mintEmeraldTheme);
  assert.deepEqual(
    [c.background, c.backgroundNear, c.grid, c.glow, c.emerald, c.ink, c.inkSoft, c.surface, c.success, c.amber],
    ["#F1FAF6", "#FCFDFB", "#C5E4D7", "#C5EFDC", "#07876D", "#17372E", "#59776B", "#FFFFFF", "#059669", "#D97706"],
  );
  assert.equal(mintEmeraldTheme.backdrop, "grid");
  assert.equal(lightTheme.backdrop, "dots");
});

test("text colours keep readable contrast on the mint canvas", () => {
  const c = mintEmeraldTheme.colors;
  assert.ok(contrast(c.ink, c.background) >= 7, "ink on background");
  assert.ok(contrast(c.inkSoft, c.backgroundNear) >= 4.5, "secondary text");
  assert.ok(contrast(c.emeraldInk, c.background) >= 4.5, "emerald keyword text");
  assert.ok(contrast(c.amberInk, c.backgroundNear) >= 4.5, "amber keyword text");
  // White on #07876D is 4.47:1: fine for the large bold labels used on emerald fills (WCAG large text needs 3:1), not for small text.
  assert.ok(contrast("#FFFFFF", c.emerald) >= 3, "white on emerald fills (large text)");
});

test("pacing constants sit inside the documented guideline ranges", () => {
  assert.ok(inRange(DUR.text, PACING.textIn));
  assert.ok(inRange(DUR.component, PACING.componentIn));
  assert.ok(inRange(DUR.packet, PACING.dataMove));
  assert.ok(inRange(DUR.sceneChange, PACING.sceneChange));
});

test("Demo V2 is 44 s at 30 fps and every scene starts where the config says", () => {
  const r = buildResolvedVideo(demoV2Config, noInput);
  assert.equal(r.durationInFrames, 1320);
  assert.equal(r.audioStatus, "silent");
  assert.deepEqual(r.scenes.map((x) => x.fromFrame), Object.values(demoV2SceneStarts));
  assert.ok(r.scenes.every((x) => x.timingSource === "estimated"));
  assert.equal(demoV2Config.narration, undefined);
});

test("Demo V2 captions: estimated, ordered, inside the video, max two lines", () => {
  const total = 1320 / 30 * 1000;
  let prevEnd = -1;
  for (const cue of demoV2Cues) {
    assert.equal(cue.timing, "estimated");
    assert.ok(cue.startMs >= prevEnd, `${cue.id} overlaps the previous cue`);
    assert.ok(cue.endMs > cue.startMs && cue.endMs <= total, `${cue.id} outside the video`);
    assert.ok(cue.endMs - cue.startMs >= 2000, `${cue.id} is on screen for under 2 s`);
    assert.ok(fitsTwoLines(cue.text, demoV2Config.captions?.fontSize ?? 48, 880), `${cue.id} may need more than two lines`);
    assert.equal(cue.words, undefined, "no fabricated word timestamps");
    prevEnd = cue.endMs;
  }
});

test("layout: content never overlaps the headline, presenter or caption bands", () => {
  for (const name of Object.keys(sceneLayouts)) {
    assert.deepEqual(layoutOverlaps(name), [], `overlap in scene layout "${name}"`);
  }
  assert.deepEqual(findOverlaps([STAGE.headline, STAGE.stage, STAGE.presenter, STAGE.caption]), []);
});

test("layout: everything stays inside the platform-safe rectangle (right edge 952, bottom 1480)", () => {
  const safe = safeRect();
  assert.equal(safe.x + safe.width, PORTRAIT.width - PORTRAIT.safeArea.right);
  for (const r of [STAGE.headline, STAGE.stage, STAGE.presenter, STAGE.caption, rects.browser, rects.server, rects.db, rects.app]) {
    assert.ok(contains(safe, r), `${r.id} leaves the safe area`);
  }
  assert.equal(STAGE.caption.y + STAGE.caption.height, PORTRAIT.height - PORTRAIT.captionBottom);
});

test("layout: the browser window is tall enough for all three users (Grace is not clipped)", () => {
  const needed = USER_LIST.chrome + USER_LIST.border * 2 + USER_LIST.padding * 2 + 3 * USER_LIST.rowHeight + 2 * USER_LIST.rowGap;
  assert.equal(browserHeightFor(3), needed);
  assert.ok(GEO.browser.height >= needed);
  assert.ok(browserHeightFor(4) > browserHeightFor(3), "height grows with the content");
});

test("layout: table and JSON card heights equal their content", () => {
  assert.equal(dataTableHeight(3, true), TABLE_TITLE_HEIGHT + TABLE_HEAD_HEIGHT + 3 * TABLE_ROW_HEIGHT + 8);
  assert.equal(jsonCardHeight(5, true), 52 + 5 * JSON_LINE_HEIGHT + 22);
  const tableTop = GEO.table.y - dataTableHeight(3, true) / 2;
  const jsonBottom = GEO.table.y + jsonCardHeight(5, true) / 2;
  assert.ok(tableTop >= STAGE.stage.y - 10, "table clears the headline");
  assert.ok(jsonBottom + 56 + 8 <= rects.server.y, "transform chip fits between the JSON card and the server");
});

test("presenter: poses follow the timeline and point toward targets", () => {
  const anchor = { x: 224, y: 1285 };
  assert.equal(poseToward(anchor, { x: 800, y: 910 }), "pointUpRight", "default pointing is diagonal up-right");
  assert.equal(poseToward({ x: 800, y: 1285 }, { x: 100, y: 910 }), "pointUpLeft");
  assert.equal(poseToward({ x: 800, y: 1285 }, { x: 690, y: 360 }), "pointUpLeft", "a target up and slightly left still points up-left");
  assert.equal(poseToward({ x: 800, y: 1285 }, { x: 800, y: 360 }), "pointUp", "only a target straight above is pointUp");
  const tl = [{ at: 0, pose: "thinking" as const }, { at: 100, pointAt: { x: 800, y: 910 } }];
  assert.equal(resolvePose(tl, 50, anchor).pose, "thinking");
  const later = resolvePose(tl, 104, anchor);
  assert.equal(later.pose, "pointUpRight");
  assert.equal(later.previous, "thinking");
  assert.equal(later.sinceChange, 4);
});

test("presenter: the personal reaction pack is the default and anime stays selectable", () => {
  assert.equal(defaultPresenterKind, "personal");
  assert.equal(resolvePresenterAssets(undefined), presenterAssets.personal);
  assert.equal(resolvePresenterAssets("anime").kind, "svg");
  const personal = presenterAssets.personal;
  assert.equal(personal.kind, "images");
  if (personal.kind === "images") {
    assert.equal(personal.dir, "presenters/personal");
    assert.deepEqual(personal.availablePoses, PERSONAL_POSES);
  }
});

test("presenter: missing poses fall back to the closest available reaction, never to a broken image", () => {
  assert.equal(resolveAvailablePose("pointUp", PERSONAL_POSES), "pointUpRight");
  assert.equal(resolveAvailablePose("pointRight", PERSONAL_POSES), "pointUpRight");
  assert.equal(resolveAvailablePose("pointLeft", PERSONAL_POSES), "explaining");
  assert.equal(resolveAvailablePose("pointUpLeft", PERSONAL_POSES), "explaining", "without mirroring the up-left point never shows a wrong-way photo");
  assert.equal(resolveAvailablePose("happy", PERSONAL_POSES), "confident");
  assert.equal(resolveAvailablePose("confused", PERSONAL_POSES), "thinking");
  assert.equal(resolveAvailablePose("thinking", PERSONAL_POSES), "thinking");
  assert.equal(resolveAvailablePose("happy", ["neutral"]), "neutral");
});

test("presenter: optional mirroring flips the up-right point into an up-left point and never touches other poses", () => {
  assert.deepEqual(PERSONAL_MIRRORS, { pointUpLeft: "pointUpRight" });
  assert.deepEqual(resolvePoseFile("pointUpRight", PERSONAL_POSES, PERSONAL_MIRRORS, true), { file: "pointUpRight", flip: false });
  assert.deepEqual(resolvePoseFile("pointUpLeft", PERSONAL_POSES, PERSONAL_MIRRORS, true), { file: "pointUpRight", flip: true });
  assert.deepEqual(resolvePoseFile("pointUpLeft", PERSONAL_POSES, PERSONAL_MIRRORS, false), { file: "explaining", flip: false }, "mirroring is opt-in");
  assert.deepEqual(resolvePoseFile("pointUpLeft", PERSONAL_POSES, {}, true), { file: "explaining", flip: false }, "no mirror source listed");
  for (const p of PERSONAL_POSES) {
    assert.equal(resolvePoseFile(p, PERSONAL_POSES, PERSONAL_MIRRORS, true).flip, false, `${p} is never flipped`);
  }
  const pack = presenterAssets.personal;
  assert.ok(pack.kind === "images" && pack.mirrors === PERSONAL_MIRRORS, "the personal pack lists its mirrors");
});

test("presenter: Demo V2 plan uses only poses the personal pack can show, in the right contexts, and is not in every scene", () => {
  const aspect = PERSONAL_IMAGE_SIZE.width / PERSONAL_IMAGE_SIZE.height;
  const shown = new Set<string>();
  const flipped: string[] = [];
  const halves = [
    { tl: FIRST_HALF, side: PRESENTER_SIDES.first, mirror: false },
    { tl: SECOND_HALF, side: PRESENTER_SIDES.second, mirror: true },
  ];
  for (const { tl, side, mirror } of halves) {
    const b = presenterBox(side, PRESENTER_SCALE, aspect);
    const anchor = { x: b.x + b.width / 2, y: b.y + b.height };
    for (const k of tl) {
      const pose = k.pose ?? (k.pointAt ? poseToward(anchor, k.pointAt) : "neutral");
      const r = resolvePoseFile(pose, PERSONAL_POSES, PERSONAL_MIRRORS, mirror);
      shown.add(r.file);
      if (r.flip) flipped.push(pose);
      if (k.pointAt) {
        // Pointing must lead toward the target: a flipped or unflipped up-right/up-left photo, never the wrong way.
        const towardRight = k.pointAt.x > anchor.x;
        assert.ok(pose.startsWith("pointUp"), "pointing uses a diagonal-up pose");
        assert.equal(towardRight, r.file === "pointUpRight" && !r.flip, `${pose} at (${k.pointAt.x},${k.pointAt.y}) leads toward the target`);
      }
    }
  }
  for (const p of PERSONAL_POSES) assert.ok(shown.has(p), `plan uses ${p}`);
  assert.ok(flipped.length >= 2, "the right-hand presenter uses the mirrored up-left point");
  assert.equal(PRESENTER_SIDES.first, "left");
  assert.equal(PRESENTER_SIDES.second, "right");
  assert.equal(FIRST_HALF[0].pose, "neutral", "introduction is neutral");
  assert.equal(SECOND_HALF[SECOND_HALF.length - 1].pose, "confident", "the takeaway is confident");
  // Optional per scene: the presenter is absent for the first part of the data scene.
  const gap = PRESENTER_WINDOWS.second.enterAt - (PRESENTER_WINDOWS.first.exitAt + 18);
  assert.ok(gap > 90, `presenter steps out for ${gap} frames`);
  // Keyframes are time-ordered.
  for (const tl of [FIRST_HALF, SECOND_HALF]) for (let i = 1; i < tl.length; i++) assert.ok(tl[i].at > tl[i - 1].at);
});

test("presenter: the personal presenter stays inside its own band and clear of diagrams, captions and the safe zone", () => {
  const aspect = PERSONAL_IMAGE_SIZE.width / PERSONAL_IMAGE_SIZE.height;
  for (const side of ["left", "right"] as const) {
  const box = { id: "presenter", ...presenterBox(side, PRESENTER_SCALE, aspect) };
  assert.ok(contains(STAGE.presenter, box), `${side}: inside the presenter band`);
  assert.ok(contains(safeRect(), box), `${side}: inside the platform-safe rectangle`);
  for (const name of Object.keys(sceneLayouts)) {
    const others = sceneLayouts[name].filter((r) => r !== STAGE.presenter);
    assert.deepEqual(findOverlaps([...others, box]), [], `${side}: no overlap in scene ${name}`);
    for (const r of others.filter((o) => o.id !== "caption" && o !== STAGE.headline)) {
      const gap = box.y - (r.y + r.height);
      const sideBySide = box.x + box.width <= r.x || r.x + r.width <= box.x;
      assert.ok(sideBySide || gap >= PRESENTER_CLEARANCE, `${side}: ${r.id} keeps ${PRESENTER_CLEARANCE}px clear of the presenter in scene ${name} (gap ${gap})`);
    }
  }
  }
});

console.log(`\n${passed} tests passed`);
