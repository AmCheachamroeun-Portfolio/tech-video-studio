// Demo V3 and its building blocks: private-package import, scene mapping, beats, choreography, layout.
// SYNTHETIC data only: made-up timings, placeholder text and silent audio. No personal narration.
// Run: npm run test:v3
import assert from "node:assert/strict";
import { mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { buildPresenterPlan } from "../src/components/presenter/narrationPlan";
import { presenterBox } from "../src/components/presenter/Presenter";
import { PERSONAL_IMAGE_SIZE } from "../src/config/presenters";
import { planChoreography } from "../src/compositions/demoV3/choreography";
import { demoV3Config, NARRATION_FOLDER, PRESENTER, REACTIONS } from "../src/compositions/demoV3/config";
import { beatLayouts, rects } from "../src/compositions/demoV3/geometry";
import { demoV2Config, demoV2Cues } from "../src/compositions/demoV2/config";
import { demoConfig } from "../src/compositions/demo/config";
import { beatsFromResolved, beatValue, fitDuration, phraseFrame } from "../src/lib/beats";
import { activeCue } from "../src/lib/captions";
import { msToFrames, msToFramesCeil } from "../src/lib/frames";
import { contains, findOverlaps, safeRect, STAGE } from "../src/lib/layout";
import {
  assignScenesBySegment,
  encodeWav,
  importNarrationPackage,
  isMacMetadata,
  validateNarrationDocument,
  type NarrationDocument,
  type PackageFiles,
} from "../src/lib/narration";
import { normalizeContract } from "../src/lib/narration/normalize";
import { buildResolvedVideo, type LoadedNarrationPackage } from "../src/lib/resolve";
import { seriesDuration } from "../src/lib/timing";
import { measureAudioMsNode, readPackageSource, sha256Hex, writePackageFiles } from "./lib/packageIO";
import { packageContents } from "../src/lib/narration/package";
import { writeZip } from "./lib/zip";

const queue: { name: string; fn: () => void | Promise<void> }[] = [];
const test = (name: string, fn: () => void | Promise<void>) => queue.push({ name, fn });
const enc = (s: string) => new TextEncoder().encode(s);

/** Phrases of the given lengths with a fixed pause between them. */
const synthetic = (lengthsMs: number[], pauseMs = 500) => {
  let cursor = 0;
  const segments = lengthsMs.map((length, i) => {
    const startMs = cursor;
    cursor += length + pauseMs;
    return { id: `p00${i + 1}`, startMs, endMs: startMs + length, text: `Synthetic phrase ${i + 1} ខ្មែរ` };
  });
  const durationMs = cursor - pauseMs;
  const wav = encodeWav(new Int16Array(Math.round((durationMs * 16000) / 1000)), 16000);
  const document: NarrationDocument = {
    schemaVersion: "1.0.0",
    projectId: "synthetic-v3",
    title: "SYNTHETIC v3 test",
    language: "mixed",
    audio: { file: "narration.wav", durationMs, metadata: { format: "wav", synthetic: true, sha256: sha256Hex(wav) } },
    segments,
  };
  return { document, wav, durationMs };
};
const LENGTHS = [3100, 3900, 4400, 3500, 4100];

const loaded = (document: NarrationDocument): LoadedNarrationPackage => {
  const narration = normalizeContract(validateNarrationDocument(document)).narration;
  assert.ok(narration);
  return { document: narration, measuredAudioMs: document.audio.durationMs, audioSrc: `${NARRATION_FOLDER}/narration.wav` };
};
const resolve = (pkg: LoadedNarrationPackage | null, missing = false) =>
  buildResolvedVideo(demoV3Config, {
    narration: pkg,
    narrationDurationSec: null,
    narrationMissing: missing,
    manifest: null,
    sceneAudio: {},
    trackCues: [],
    sceneCues: {},
    musicAvailable: false,
    soundEffectsAvailable: [],
    warnings: [],
  });

/** The shape a macOS "Compress" of an exported folder produces. */
const macZip = (extra: { name: string; data: Uint8Array }[] = []) => {
  const { document, wav } = synthetic(LENGTHS);
  const files = [
    { name: "export/timing.json", data: enc(JSON.stringify(document)) },
    { name: "export/narration.wav", data: wav },
    { name: "__MACOSX/export/._timing.json", data: enc("meta") },
    { name: "__MACOSX/export/._narration.wav", data: enc("meta") },
    { name: "export/.DS_Store", data: enc("meta") },
    ...extra,
  ];
  return writeZip(files);
};

const importZip = async (zip: Uint8Array, check: (files: PackageFiles) => PackageFiles = (f) => f) => {
  const dir = mkdtempSync(join(tmpdir(), "v3-zip-"));
  try {
    const path = join(dir, "export.zip");
    writeFileSync(path, zip);
    const source = check(readPackageSource(path).files);
    const report = await importNarrationPackage(source, { measureAudioMs: measureAudioMsNode, sha256: sha256Hex });
    let written: string[] = [];
    if (report.ok) {
      const out = join(dir, "out");
      writePackageFiles(packageContents(source), report.files, out);
      written = readdirSync(out).sort();
    }
    return { report, written };
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
};

test("import: a macOS ZIP (root folder, __MACOSX, .DS_Store) imports and writes only package files", async () => {
  const { report, written } = await importZip(macZip());
  assert.ok(report.ok, JSON.stringify(report.issues));
  assert.deepEqual(written, ["narration.wav", "timing.json"]);
  assert.equal(report.ignoredMetadata.length, 3);
  assert.equal(report.checksum, "verified");
  assert.deepEqual(report.issues, []);
});

test("import: metadata names are recognised narrowly", () => {
  for (const name of ["__MACOSX/a", "x/__MACOSX/b", ".DS_Store", "x/.DS_Store", "x/._narration.wav"]) assert.ok(isMacMetadata(name), name);
  for (const name of ["narration.wav", "x/DS_Store", "my__MACOSX/a", "a._b.txt"]) assert.ok(!isMacMetadata(name), name);
});

test("import: filtering metadata does not weaken path safety", async () => {
  for (const name of ["__MACOSX/../../evil", "export/__MACOSX/../x", "/__MACOSX/abs", "../.DS_Store"]) {
    const report = await importNarrationPackage(new Map([...synthetic(LENGTHS).document.segments.map((s) => [s.id, enc("x")] as const), [name, enc("x")]]), {});
    assert.equal(report.ok, false, name);
    assert.ok(report.issues.some((i) => i.code === "invalid-file-reference" && i.path === name), name);
  }
});

test("import: a wrong audio checksum is rejected and nothing is written", async () => {
  const { report, written } = await importZip(macZip(), (files) => {
    const copy = new Map(files);
    const wav = new Uint8Array(copy.get("export/narration.wav") as Uint8Array);
    wav[wav.length - 1] ^= 1;
    return copy.set("export/narration.wav", wav);
  });
  assert.equal(report.ok, false);
  assert.ok(report.issues.some((i) => i.code === "audio-checksum-mismatch"));
  assert.deepEqual(written, []);
});

test("import: the measured WAV duration matches the declared one", async () => {
  const { wav, durationMs } = synthetic(LENGTHS);
  assert.equal(await measureAudioMsNode("narration.wav", wav), durationMs);
});

test("storyboard: scene ids are assigned from segment ids; packages stay untouched without a mapping", () => {
  const narration = loaded(synthetic(LENGTHS).document).document;
  assert.equal(assignScenesBySegment(narration, [{ id: "a" }]), narration);
  const mapped = assignScenesBySegment(narration, demoV3Config.scenes);
  assert.deepEqual(mapped.segments.map((s) => s.sceneId), ["hook", "request", "process", "response", "takeaway"]);
  assert.deepEqual(assignScenesBySegment(narration, [{ id: "a", startsAtSegment: "p002" }, { id: "b", startsAtSegment: "p004" }]).segments.map((s) => s.sceneId), ["a", "a", "a", "b", "b"]);
  assert.throws(() => assignScenesBySegment(narration, [{ id: "a", startsAtSegment: "nope" }]), /unknown-segment/);
  assert.throws(() => assignScenesBySegment(narration, [{ id: "a", startsAtSegment: "p003" }, { id: "b", startsAtSegment: "p002" }]), /scene-order/);
});

test("timing: scene boundaries and total length come from the narration, without cumulative rounding", () => {
  for (const lengths of [LENGTHS, [2600, 3333, 7777, 3001, 5009], [20000, 30000, 30000, 25000, 15000]]) {
    const { document, durationMs } = synthetic(lengths, 607);
    const r = resolve(loaded(document));
    assert.deepEqual(r.scenes.map((s) => s.fromFrame), document.segments.map((s) => msToFrames(s.startMs, 30)));
    assert.equal(r.durationInFrames, msToFramesCeil(durationMs + 1200, 30));
    assert.equal(seriesDuration(r.scenes), r.durationInFrames);
    assert.equal(r.audioStatus, "actual");
    assert.ok(r.scenes.every((s) => s.timingSource === "actual" && s.transitionFrames === 0));
  }
});

test("captions: one cue per phrase on the narration's own timestamps, gone during pauses", () => {
  const { document } = synthetic(LENGTHS);
  const { cues } = resolve(loaded(document));
  assert.deepEqual(cues.map((c) => [c.startMs, c.endMs, c.text]), document.segments.map((s) => [s.startMs, s.endMs, s.text]));
  assert.ok(cues.every((c) => c.words === undefined), "no word timing is invented");
  assert.equal(activeCue(cues, document.segments[0].endMs + 100), null);
});

test("beats: phrase fractions and durations stay inside the scene", () => {
  const beats = beatsFromResolved(resolve(loaded(synthetic(LENGTHS).document)));
  assert.equal(beats.length, 5);
  for (const b of beats) {
    assert.ok(b.measured && b.from <= b.speechFrom && b.speechTo <= b.to);
    assert.equal(phraseFrame(b, 0), b.speechFrom);
    assert.equal(phraseFrame(b, 2), b.speechTo);
    assert.ok(b.speechFrom + fitDuration(b, b.speechFrom, 10_000) <= b.to);
  }
  assert.equal(beatValue(beats[2].from - 1, beats, [0, 0, 1, 0, 0]), 0);
  assert.equal(beatValue(beats[2].from + 18, beats, [0, 0, 1, 0, 0]), 1);
});

test("choreography: every animation starts and ends inside its own scene, in order (short and long phrases)", () => {
  for (const lengths of [LENGTHS, [2500, 2500, 3000, 2500, 2500], [20000, 30000, 30000, 25000, 15000]]) {
    const beats = beatsFromResolved(resolve(loaded(synthetic(lengths).document)));
    const p = planChoreography(beats);
    const inside = (at: number, end: number, i: number) => assert.ok(at >= beats[i].from && end <= beats[i].to, `${lengths[0]}: scene ${i} ${at}-${end} outside ${beats[i].from}-${beats[i].to}`);
    inside(p.questionAt, p.questionAt, 0);
    inside(p.requestLaneAt, p.request.arrive, 1);
    inside(p.query.at, p.query.arrive, 2);
    inside(p.rows.at, p.rows.arrive, 2);
    assert.ok(p.query.arrive < p.rows.at, "the query reaches the database before rows come back");
    inside(p.jsonAt, p.response.arrive, 3);
    p.loop.forEach((t, i) => {
      inside(t.at, t.arrive, 4);
      if (i > 0) assert.ok(t.at >= p.loop[i - 1].arrive);
    });
  }
});

test("presenter: reactions follow segments and none are dropped", () => {
  const r = resolve(loaded(synthetic(LENGTHS).document));
  assert.ok(r.narration);
  const plan = buildPresenterPlan(r.narration, REACTIONS);
  assert.deepEqual(plan.skipped, []);
  assert.deepEqual(plan.timeline.map((k) => k.pose ?? "point"), ["thinking", "point", "explaining", "point", "confident"]);
  assert.equal(plan.timeline[0].at, 0);
});

test("missing private narration: silent preview with estimated timing, reported as awaiting audio", () => {
  const r = resolve(null, true);
  assert.equal(r.audioStatus, "awaiting");
  assert.equal(r.durationInFrames, 600);
  assert.equal(r.narration, undefined);
  assert.deepEqual(r.cues, []);
  const beats = beatsFromResolved(r);
  assert.ok(beats.every((b) => !b.measured));
  assert.ok(planChoreography(beats).response.arrive < beats[3].to);
});

test("layout: nothing overlaps in any beat and every card is inside the platform-safe area", () => {
  const box = { id: "presenter-image", ...presenterBox(PRESENTER.side, PRESENTER.scale, PERSONAL_IMAGE_SIZE.width / PERSONAL_IMAGE_SIZE.height) };
  assert.ok(contains(STAGE.presenter, box));
  for (const [name, layout] of Object.entries(beatLayouts)) {
    assert.deepEqual(findOverlaps(layout), [], name);
    for (const r of layout) assert.ok(contains(safeRect(), r), `${name}: ${r.id} leaves the safe area`);
  }
  assert.ok(rects.records.y >= STAGE.stage.y);
});

test("privacy: the narration folder and render folder are git-ignored", () => {
  const ignored = readFileSync(join(process.cwd(), ".gitignore"), "utf8").split("\n").map((l) => l.trim());
  for (const line of ["/narration/", "/public/private/", "out", "public/presenters/personal/", "public/presenters/source/"]) assert.ok(ignored.includes(line), line);
  assert.ok(!ignored.includes("public") && !ignored.includes("public/"), "public/ itself is not ignored");
  assert.ok(NARRATION_FOLDER.startsWith("private/"));
  assert.equal(demoV3Config.captions?.cues, undefined, "no narration text or timing is committed with the storyboard");
});

test("compatibility: Demo V1 and V2 keep their length and captions", () => {
  const input = { narrationDurationSec: null, narrationMissing: false, manifest: null, sceneAudio: {}, sceneCues: {}, musicAvailable: false, soundEffectsAvailable: [], warnings: [] };
  const v1 = buildResolvedVideo(demoConfig, { ...input, trackCues: demoConfig.captions?.cues ?? [] });
  const v2 = buildResolvedVideo(demoV2Config, { ...input, trackCues: demoV2Cues });
  assert.equal(v1.durationInFrames, 450);
  assert.equal(v2.durationInFrames, 1320);
  assert.equal(v2.cues.length, demoV2Cues.length);
});

const main = async () => {
  let failed = 0;
  for (const { name, fn } of queue) {
    try {
      await fn();
      console.log(`  ok  ${name}`);
    } catch (e) {
      failed += 1;
      console.log(`  FAIL ${name}\n       ${(e as Error).message.split("\n").slice(0, 8).join("\n       ")}`);
    }
  }
  console.log(`\n${queue.length - failed} passed, ${failed} failed (of ${queue.length})`);
  process.exitCode = failed > 0 ? 1 : 0;
};
void main();
