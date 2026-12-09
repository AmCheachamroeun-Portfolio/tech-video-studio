// Logic self-test for timing, subtitle import and audio resolution. No browser needed.
// Run: npm run test:logic
import assert from "node:assert/strict";
import { defaultTheme } from "../src/config/theme";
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

console.log(`\n${passed} tests passed`);
