// Narration pipeline tests: contract, importer, ZIP safety, frame maths, synchronisation, durations.
// Real code paths only (no mocks): the fixture package, real files in a temp folder, real ZIP bytes,
// real WAV (and, when ffmpeg exists, real MP3) audio. Run: npm run test:narration
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { deflateRawSync } from "node:zlib";
import { narrationToCues } from "../src/lib/narration/normalize";
import { buildPresenterPlan } from "../src/components/presenter/narrationPlan";
import { PORTRAIT } from "../src/config/formats";
import { defaultTheme } from "../src/config/theme";
import { demoV2Config, demoV2Cues, demoV2SceneStarts } from "../src/compositions/demoV2/config";
import { fixtureConfig, fixtureEvents, fixtureReactions } from "../src/compositions/narrationFixture/config";
import {
  activeIndexAtFrame,
  activeIndexAtMs,
  framesToMs,
  framesToSeconds,
  msRangeToFrames,
  msToFrames,
  msToFramesCeil,
  secondsToFrames,
} from "../src/lib/frames";
import { wordGaps } from "../src/lib/text";
import { activeCue, parseTimingJson } from "../src/lib/captions";
import {
  buildTimeline,
  checkAgainstMeasuredAudio,
  computeNarrationDuration,
  encodeWav,
  importNarrationPackage,
  latestBindingEndMs,
  pauseAtFrame,
  resolveBinding,
  segmentAtFrame,
  segmentProgress,
  unresolvedBindings,
  validateNarrationDocument,
  wavDurationMs,
  type NarrationDocument,
  type NormalizedNarration,
  type PackageFiles,
} from "../src/lib/narration";
import { normalizeContract } from "../src/lib/narration/normalize";
import { buildResolvedVideo, type LoadedNarrationPackage } from "../src/lib/resolve";
import type { VideoConfig } from "../src/types/video";
import { buildFixturePackage, FIXTURE_AUDIO_MS } from "./lib/fixture";
import { measureAudioMsNode, readPackageDir, readPackageSource, writePackageFiles } from "./lib/packageIO";
import { crc32, readZip, writeZip, ZipError, type ZipEntryInput } from "./lib/zip";

const enc = (s: string) => new TextEncoder().encode(s);
const clone = <T,>(v: T): T => JSON.parse(JSON.stringify(v)) as T;
const root = process.cwd();
const readJson = (p: string) => JSON.parse(readFileSync(join(root, p), "utf8")) as unknown;

let passed = 0;
const failures: string[] = [];
const skipped: string[] = [];
const queue: { name: string; fn: () => void | Promise<void> }[] = [];
const test = (name: string, fn: () => void | Promise<void>) => queue.push({ name, fn });

const codes = (issues: { code: string }[]) => issues.map((i) => i.code);
const errorCodes = (issues: { severity: string; code: string }[]) => issues.filter((i) => i.severity === "error").map((i) => i.code);
const fixture = () => buildFixturePackage();
const fixtureNarration = (): NormalizedNarration => {
  const r = normalizeContract(validateNarrationDocument(fixture().document));
  assert.ok(r.narration);
  return r.narration;
};
const asPackage = (entries: Record<string, Uint8Array | string>): PackageFiles =>
  new Map(Object.entries(entries).map(([k, v]) => [k, typeof v === "string" ? enc(v) : v]));
const silence = (ms: number) => encodeWav(new Int16Array(Math.round((ms * 16000) / 1000)), 16000);
const importIt = (files: PackageFiles, projectId = "t-pkg") => importNarrationPackage(files, { fallbackProjectId: projectId, measureAudioMs: measureAudioMsNode });

/** Minimal JSON-Schema checker for the subset schemas/narration.schema.json uses, so the schema file is really exercised. */
const schemaErrors = (schema: unknown, value: unknown, rootSchema: Record<string, unknown>, path = "$"): string[] => {
  const s = schema as Record<string, unknown>;
  const out: string[] = [];
  if (typeof s.$ref === "string") {
    const target = s.$ref.replace("#/", "").split("/").reduce<unknown>((o, k) => (o as Record<string, unknown>)[k], rootSchema);
    out.push(...schemaErrors(target, value, rootSchema, path));
  }
  const typeOf = (v: unknown) => (Array.isArray(v) ? "array" : v === null ? "null" : Number.isInteger(v) ? "integer" : typeof v);
  if (typeof s.type === "string") {
    const t = typeOf(value);
    const ok = t === s.type || (s.type === "number" && t === "integer") || (s.type === "object" && t === "object");
    if (!ok) {
      return [...out, `${path}: expected ${s.type}, got ${t}`];
    }
  }
  if (Array.isArray(s.enum) && !s.enum.includes(value)) {
    out.push(`${path}: not in enum`);
  }
  if (typeof value === "number") {
    if (typeof s.minimum === "number" && value < s.minimum) out.push(`${path}: below minimum`);
    if (typeof s.maximum === "number" && value > s.maximum) out.push(`${path}: above maximum`);
  }
  if (typeof value === "string") {
    if (typeof s.minLength === "number" && value.length < s.minLength) out.push(`${path}: too short`);
    if (typeof s.maxLength === "number" && value.length > s.maxLength) out.push(`${path}: too long`);
    if (typeof s.pattern === "string" && !new RegExp(s.pattern, "u").test(value)) out.push(`${path}: pattern`);
  }
  if (Array.isArray(value)) {
    if (typeof s.minItems === "number" && value.length < s.minItems) out.push(`${path}: too few items`);
    if (s.items) value.forEach((v, i) => out.push(...schemaErrors(s.items, v, rootSchema, `${path}[${i}]`)));
  }
  if (typeof value === "object" && value !== null && !Array.isArray(value)) {
    const obj = value as Record<string, unknown>;
    for (const key of (s.required as string[] | undefined) ?? []) {
      if (!(key in obj)) out.push(`${path}: missing ${key}`);
    }
    const props = (s.properties as Record<string, unknown> | undefined) ?? {};
    for (const [key, sub] of Object.entries(props)) {
      if (key in obj) out.push(...schemaErrors(sub, obj[key], rootSchema, `${path}.${key}`));
    }
  }
  return out;
};
const schema = () => readJson("schemas/narration.schema.json") as Record<string, unknown>;
const schemaOk = (doc: unknown) => schemaErrors(schema(), doc, schema()).length === 0;

/* ═══════════════ frame maths ═══════════════ */

test("frames: boundaries round half up, durations round up, ranges never collapse", () => {
  assert.equal(msToFrames(0, 30), 0);
  assert.equal(msToFrames(16, 30), 0, "0.48 frame");
  assert.equal(msToFrames(17, 30), 1, "0.51 frame");
  assert.equal(msToFrames(1000, 30), 30);
  assert.equal(msToFramesCeil(1000, 30), 30);
  assert.equal(msToFramesCeil(1001, 30), 31, "one extra ms needs another frame");
  const r = msRangeToFrames(100, 101, 30);
  assert.equal(r.durationInFrames, 1, "a 1 ms range still gets one frame");
  assert.equal(r.to, r.from + 1);
  assert.equal(secondsToFrames(1.5, 30), 45);
  assert.equal(framesToSeconds(45, 30), 1.5);
});

test("frames: frame → ms → frame round-trips at 24, 25, 30, 50, 60 and 120 fps", () => {
  for (const fps of [24, 25, 30, 50, 60, 120]) {
    for (let f = 0; f <= 20000; f += 7) {
      assert.equal(msToFrames(framesToMs(f, fps), fps), f, `${fps} fps frame ${f}`);
    }
  }
});

test("frames: no drift over a 3 hour narration (absolute boundaries beat summing rounded durations)", () => {
  const fps = 30;
  let naive = 0;
  let abs = 0;
  let cursor = 0;
  for (let i = 0; i < 10000; i++) {
    const dur = 1017; // 30.51 frames: the worst case for per-segment rounding
    naive += Math.round((dur * fps) / 1000);
    cursor += dur;
    abs = msToFrames(cursor, fps);
  }
  const exact = (cursor * fps) / 1000;
  assert.ok(Math.abs(abs - exact) <= 0.5, `absolute boundary is within half a frame (${abs} vs ${exact})`);
  assert.ok(Math.abs(naive - exact) > 100, `summing rounded durations would drift by ${Math.round(naive - exact)} frames`);
});

test("frames: range and ms lookups handle gaps, edges and the first and last frame", () => {
  const items = [{ startMs: 0, endMs: 1000 }, { startMs: 2000, endMs: 3000 }, { startMs: 3000, endMs: 4000 }];
  assert.equal(activeIndexAtMs(items, 0), 0);
  assert.equal(activeIndexAtMs(items, 999), 0);
  assert.equal(activeIndexAtMs(items, 1000), -1, "end is exclusive");
  assert.equal(activeIndexAtMs(items, 1500), -1, "gap");
  assert.equal(activeIndexAtMs(items, 3000), 2, "back-to-back items: the later one starts");
  assert.equal(activeIndexAtMs(items, 4000), -1);
  const ranges = items.map((i) => msRangeToFrames(i.startMs, i.endMs, 30));
  assert.equal(activeIndexAtFrame(ranges, 0), 0);
  assert.equal(activeIndexAtFrame(ranges, 29), 0);
  assert.equal(activeIndexAtFrame(ranges, 30), -1);
  assert.equal(activeIndexAtFrame(ranges, 119), 2);
  assert.equal(activeIndexAtFrame(ranges, 120), -1);
});

/* ═══════════════ contract validation ═══════════════ */

test("contract: the fixture and the documentation example validate with no errors", () => {
  for (const doc of [fixture().document, readJson("examples/narration/example-narration.json")]) {
    const result = validateNarrationDocument(doc);
    assert.deepEqual(result.issues.filter((i) => i.severity === "error"), []);
    assert.ok(result.document);
  }
});

const invalid: [string, (d: NarrationDocument) => void, string][] = [
  ["unsupported major version", (d) => { d.schemaVersion = "2.0.0"; }, "unsupported-schema-version"],
  ["malformed version", (d) => { d.schemaVersion = "one"; }, "invalid-version"],
  ["duplicate segment ids", (d) => { d.segments[1].id = d.segments[0].id; }, "duplicate-segment-id"],
  ["bad segment id", (d) => { d.segments[0].id = "no spaces!"; }, "invalid-id"],
  ["negative timestamp", (d) => { d.segments[0].startMs = -5; }, "invalid-timestamp"],
  ["fractional timestamp (seconds by mistake)", (d) => { d.segments[0].endMs = 3.2; }, "invalid-timestamp"],
  ["end before start", (d) => { d.segments[0].endMs = d.segments[0].startMs; }, "invalid-range"],
  ["segments out of order", (d) => { d.segments[2].startMs = 100; d.segments[2].endMs = 900; }, "segment-out-of-order"],
  ["overlapping segments", (d) => { d.segments[1].startMs = 3000; }, "segment-overlap"],
  ["segment beyond the audio", (d) => { d.segments[5].endMs = FIXTURE_AUDIO_MS + 1; }, "segment-exceeds-audio"],
  ["word outside its segment", (d) => { (d.segments[1].words ?? [])[4].endMs = 99999; }, "invalid-words"],
  ["words out of order", (d) => { const w = d.segments[1].words ?? []; w[1].startMs = w[0].startMs - 1; }, "invalid-words"],
  ["empty words array", (d) => { d.segments[1].words = []; }, "invalid-words"],
  ["pause inside a segment", (d) => { d.pauses = [{ startMs: 4000, endMs: 5000 }]; }, "pause-overlaps-segment"],
  ["pause with end before start", (d) => { d.pauses = [{ startMs: 5000, endMs: 5000 }]; }, "pause-invalid"],
  ["pause pointing at a missing segment", (d) => { d.pauses = [{ startMs: 10800, endMs: 12000, afterSegmentId: "nope" }]; }, "invalid-id"],
  ["scene that is not contiguous", (d) => { d.segments[3].sceneId = "intro"; }, "scene-not-contiguous"],
  ["empty text", (d) => { d.segments[0].text = "   "; }, "empty-text"],
  ["missing audio object", (d) => { delete (d as Partial<NarrationDocument>).audio; }, "missing-field"],
  ["no segments", (d) => { d.segments = []; }, "missing-field"],
  ["audio path with ..", (d) => { d.audio.file = "../outside.wav"; }, "invalid-file-reference"],
  ["absolute audio path", (d) => { d.audio.file = "/etc/narration.wav"; }, "invalid-file-reference"],
  ["audio path with a drive letter", (d) => { d.audio.file = "C:/narration.wav"; }, "invalid-file-reference"],
  ["audio path with a backslash", (d) => { d.audio.file = "a\\narration.wav"; }, "invalid-file-reference"],
  ["audio as a URL", (d) => { d.audio.file = "https://example.com/narration.wav"; }, "invalid-file-reference"],
  ["unsupported audio format", (d) => { d.audio.file = "narration.ogg"; }, "unsupported-audio-format"],
  ["segment audio escaping the package", (d) => { d.segments[0].audioFile = "segments/../../x.wav"; }, "invalid-file-reference"],
  ["audio duration of zero", (d) => { d.audio.durationMs = 0; }, "invalid-timestamp"],
];
for (const [name, mutate, code] of invalid) {
  test(`contract: rejects ${name} (${code})`, () => {
    const doc = clone(fixture().document);
    mutate(doc);
    const result = validateNarrationDocument(doc);
    assert.equal(result.document, null, "an invalid document is never returned as valid");
    assert.ok(errorCodes(result.issues).includes(code), `expected ${code}, got ${codes(result.issues).join(", ")}`);
  });
}

test("contract: unknown fields and newer minor versions are accepted for forward compatibility", () => {
  const doc = clone(fixture().document) as NarrationDocument & Record<string, unknown>;
  doc.schemaVersion = "1.7.0";
  doc.someFutureField = { a: 1 };
  (doc.segments[0] as unknown as Record<string, unknown>).emphasis = "strong";
  const result = validateNarrationDocument(doc);
  assert.ok(result.document, "still valid");
  assert.ok(codes(result.issues).includes("newer-schema-version"), "but a warning is reported");
});

test("contract: overlap tolerance is configurable and defaults to strict", () => {
  const doc = clone(fixture().document);
  doc.segments[1].startMs = doc.segments[0].endMs - 20;
  assert.equal(validateNarrationDocument(doc).document, null);
  assert.ok(validateNarrationDocument(doc, { overlapToleranceMs: 50 }).document);
});

test("contract: warnings are reported for non-NFC text, partial scene ids and very short segments", () => {
  const doc = clone(fixture().document);
  doc.segments[0].text = "e\u0301"; // decomposed é
  delete doc.segments[5].sceneId;
  doc.segments[4].endMs = doc.segments[4].startMs + 30;
  doc.segments[4].words = undefined;
  const found = codes(validateNarrationDocument(doc).issues);
  for (const code of ["text-not-nfc", "partial-scene-ids", "segment-very-short"]) {
    assert.ok(found.includes(code), `${code} in ${found.join(", ")}`);
  }
});

test("contract: declared audio length vs the measured file (40 ms warning, 250 ms error, segments never beyond the audio)", () => {
  const doc = fixture().document;
  assert.deepEqual(checkAgainstMeasuredAudio(doc, FIXTURE_AUDIO_MS + 30), []);
  assert.deepEqual(codes(checkAgainstMeasuredAudio(doc, FIXTURE_AUDIO_MS + 100)), ["audio-duration-drift"]);
  assert.ok(errorCodes(checkAgainstMeasuredAudio(doc, FIXTURE_AUDIO_MS + 300)).includes("audio-duration-mismatch"));
  assert.ok(errorCodes(checkAgainstMeasuredAudio(doc, 20000)).includes("segment-exceeds-audio"), "the narration would be cut off");
});

/* ═══════════════ JSON schema file ═══════════════ */

test("schema: the schema file accepts the fixture and the example, and rejects structural mistakes the same way the validator does", () => {
  assert.ok(schemaOk(fixture().document));
  assert.ok(schemaOk(readJson("examples/narration/example-narration.json")));
  const structural: [string, (d: Record<string, unknown>) => void][] = [
    ["wrong version major", (d) => { d.schemaVersion = "2.0.0"; }],
    ["bad language", (d) => { d.language = "fr"; }],
    ["bad projectId", (d) => { d.projectId = "Not A Slug"; }],
    ["missing audio", (d) => { delete d.audio; }],
    ["no segments", (d) => { d.segments = []; }],
    ["negative ms", (d) => { (d.segments as { startMs: number }[])[0].startMs = -1; }],
    ["fractional ms", (d) => { (d.segments as { endMs: number }[])[0].endMs = 3200.5; }],
    ["bad segment id", (d) => { (d.segments as { id: string }[])[0].id = "!"; }],
    ["audio path escaping", (d) => { (d.audio as { file: string }).file = "../x.wav"; }],
    ["absolute segment audio", (d) => { (d.segments as { audioFile?: string }[])[0].audioFile = "/x.wav"; }],
    ["unsupported audio extension", (d) => { (d.audio as { file: string }).file = "x.ogg"; }],
    ["empty words", (d) => { (d.segments as { words?: unknown[] }[])[1].words = []; }],
  ];
  for (const [name, mutate] of structural) {
    const doc = clone(fixture().document) as unknown as Record<string, unknown>;
    mutate(doc);
    assert.equal(schemaOk(doc), false, `schema rejects: ${name}`);
    assert.equal(validateNarrationDocument(doc).document, null, `validator rejects: ${name}`);
  }
  // Cross-field rules are documented as validator-only: the schema cannot express them.
  const overlap = clone(fixture().document);
  overlap.segments[1].startMs = 3000;
  assert.ok(schemaOk(overlap), "an overlap is structurally fine");
  assert.equal(validateNarrationDocument(overlap).document, null, "but the validator catches it");
});

/* ═══════════════ package import ═══════════════ */

test("package: the fixture imports from memory with the real WAV measured", async () => {
  const report = await importIt(fixture().files);
  assert.ok(report.ok, JSON.stringify(report.issues));
  assert.equal(report.measuredAudioMs, FIXTURE_AUDIO_MS);
  assert.equal(report.narration?.segments.length, 6);
  assert.equal(report.narration?.source, "contract");
  assert.deepEqual(report.issues, [], "a clean package has no warnings or errors");
  assert.ok(report.files.includes("segments/001-intro.wav") && report.files.includes("narration.wav"));
});

test("package: a folder on disk and a ZIP of the same package import identically", async () => {
  const dir = mkdtempSync(join(tmpdir(), "narration-test-"));
  try {
    const { files } = fixture();
    const folder = join(dir, "folder");
    writePackageFiles(files, [...files.keys()], folder);
    const fromFolder = await importIt(readPackageDir(folder));
    const entries: ZipEntryInput[] = [...files].map(([name, data]) => ({ name: `narration-package/${name}`, data })); // shared root folder, as zip tools add
    const zipPath = join(dir, "package.zip");
    writeFileSync(zipPath, writeZip(entries));
    const source = readPackageSource(zipPath);
    assert.equal(source.kind, "zip");
    const fromZip = await importIt(source.files);
    assert.ok(fromFolder.ok && fromZip.ok);
    assert.deepEqual(fromZip.files, fromFolder.files);
    assert.deepEqual(fromZip.narration?.segments, fromFolder.narration?.segments);
    assert.equal(fromZip.measuredAudioMs, fromFolder.measuredAudioMs);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test("package: SRT-only and VTT-only packages import with phrase timing and invent nothing", async () => {
  const srt = "1\n00:00:00,500 --> 00:00:02,500\nHello world\n\n2\n00:00:03,000 --> 00:00:05,000\nសួស្តី Client\n";
  const vtt = "WEBVTT\n\n00:00:00.500 --> 00:00:02.500\nHello world\n\n00:00:03.000 --> 00:00:05.000\nសួស្តី Client\n";
  for (const [name, body, source] of [["captions.srt", srt, "srt"], ["captions.vtt", vtt, "vtt"]] as const) {
    const report = await importIt(asPackage({ "narration.wav": silence(6000), [name]: body }));
    assert.ok(report.ok, JSON.stringify(report.issues));
    const n = report.narration as NormalizedNarration;
    assert.equal(n.source, source);
    assert.equal(n.segments.length, 2);
    assert.equal(n.segments[0].startMs, 500);
    assert.equal(n.segments[1].text, "សួស្តី Client");
    assert.ok(n.segments.every((s) => s.sceneId === undefined && s.words === undefined), "no scene ids or words are fabricated");
    assert.ok(codes(report.issues).includes("captions-only"));
    assert.equal(n.audio.durationMs, 6000, "duration comes from the real audio");
  }
});

test("package: a legacy caption JSON keeps real word timing and reports that scene ids are missing", async () => {
  const legacy = [
    { text: "Hello big world", start: 0.5, end: 2.5, words: [{ text: "Hello", start: 0.5, end: 1.0 }, { text: "big", start: 1.0, end: 1.6 }, { text: "world", start: 1.6, end: 2.5 }] },
    { text: "No words here", start: 3, end: 4 },
  ];
  const report = await importIt(asPackage({ "narration.wav": silence(5000), "timing.json": JSON.stringify(legacy) }));
  assert.ok(report.ok, JSON.stringify(report.issues));
  const n = report.narration as NormalizedNarration;
  assert.equal(n.source, "legacy-caption-json");
  assert.equal(n.segments[0].words?.length, 3);
  assert.equal(n.segments[0].words?.[2].endMs, 2500);
  assert.equal(n.segments[1].words, undefined);
  assert.ok(codes(report.issues).includes("legacy-format"));
});

test("package: a legacy scenes.json manifest plus captions assigns scene ids from the spans", async () => {
  const manifest = { timing: "actual", scenes: [{ id: "a", startSec: 0, endSec: 3 }, { id: "b", startSec: 3, endSec: 6 }] };
  const srt = "1\n00:00:00,500 --> 00:00:02,500\nOne\n\n2\n00:00:03,200 --> 00:00:05,000\nTwo\n";
  const report = await importIt(asPackage({ "narration.wav": silence(6000), "timing.json": JSON.stringify(manifest), "captions.srt": srt }));
  assert.ok(report.ok, JSON.stringify(report.issues));
  assert.deepEqual(report.narration?.segments.map((s) => s.sceneId), ["a", "b"]);
});

const fixtureWith = (change: (f: Map<string, Uint8Array>) => void): PackageFiles => {
  const files = new Map(fixture().files);
  change(files);
  return files;
};
const importErrors = async (files: PackageFiles) => errorCodes((await importIt(files)).issues);

test("package: reports a missing audio file, a missing timing source and an empty package", async () => {
  assert.ok((await importErrors(fixtureWith((f) => f.delete("narration.wav")))).includes("missing-audio-file"));
  assert.ok((await importErrors(asPackage({ "narration.wav": silence(1000) }))).includes("missing-required-file"));
  assert.ok((await importErrors(asPackage({}))).length > 0);
});

test("package: reports broken or unsupported timing.json, bad encoding and unreadable audio", async () => {
  const withFile = (name: string, bytes: Uint8Array): PackageFiles => fixtureWith((f) => { f.set(name, bytes); });
  const v2 = { ...fixture().document, schemaVersion: "2.0.0" };
  const cases: [string, Uint8Array, string][] = [
    ["timing.json", enc("{ not json"), "invalid-json"],
    ["timing.json", new Uint8Array([0xff, 0xfe, 0xfd]), "invalid-encoding"],
    ["timing.json", enc(JSON.stringify(v2)), "unsupported-schema-version"],
    ["timing.json", enc('{"hello":1}'), "unknown-timing-format"],
    ["narration.wav", enc("this is not audio"), "audio-unreadable"],
  ];
  for (const [name, bytes, code] of cases) {
    const found = await importErrors(withFile(name, bytes));
    assert.ok(found.includes(code), `${code}: got ${found.join(", ")}`);
  }
});

test("package: a declared duration that disagrees with the real audio is an error, never silently accepted", async () => {
  const codesFound = await importErrors(fixtureWith((f) => f.set("narration.wav", silence(10000))));
  assert.ok(codesFound.includes("audio-duration-mismatch"), codesFound.join(","));
  assert.ok(codesFound.includes("segment-exceeds-audio"), "and the segments would be cut off");
});

test("package: subtitles that disagree with timing.json are reported as warnings (JSON stays canonical)", async () => {
  const files = fixtureWith((f) => {
    f.set("captions.srt", enc("1\n00:00:09,000 --> 00:00:10,000\nWrong text\n"));
  });
  const report = await importIt(files);
  assert.ok(report.ok, "warnings do not block the import");
  assert.ok(codes(report.issues).includes("subtitle-count-mismatch") || codes(report.issues).includes("subtitle-timing-mismatch"));
  assert.equal(report.narration?.segments[0].text, fixture().document.segments[0].text, "text still comes from timing.json");
});

test("package: unexpected files and unreferenced segment audio are reported and not imported", async () => {
  const report = await importIt(fixtureWith((f) => { f.set("notes.docx", enc("x")); f.set("segments/999-extra.wav", silence(500)); }));
  assert.ok(report.ok);
  assert.ok(codes(report.issues).includes("unexpected-file") && codes(report.issues).includes("unreferenced-segment-audio"));
  assert.ok(!report.files.includes("notes.docx") && !report.files.includes("segments/999-extra.wav"));
});

test("package: a segment audio file that does not exist is an error", async () => {
  assert.ok((await importErrors(fixtureWith((f) => f.delete("segments/001-intro.wav")))).includes("missing-audio-file"));
});

test("package: unsafe member names inside a package are rejected", async () => {
  for (const name of ["../evil.txt", "/abs.txt", "a\\b.txt", "C:/x.txt"]) {
    const report = await importIt(fixtureWith((f) => f.set(name, enc("x"))));
    assert.equal(report.ok, false, name);
    assert.ok(errorCodes(report.issues).includes("invalid-file-reference"), name);
  }
});

test("package: oversized files are rejected by the configured limit", async () => {
  const report = await importNarrationPackage(fixture().files, { measureAudioMs: measureAudioMsNode, maxFileBytes: 1000 });
  assert.equal(report.ok, false);
  assert.ok(errorCodes(report.issues).includes("file-too-large"));
});

test("package: a real MP3 is decoded and its duration verified (needs ffmpeg)", async () => {
  const dir = mkdtempSync(join(tmpdir(), "narration-mp3-"));
  try {
    const wav = join(dir, "in.wav");
    const mp3 = join(dir, "narration.mp3");
    writeFileSync(wav, silence(3000));
    try {
      execFileSync("ffmpeg", ["-v", "error", "-y", "-i", wav, "-codec:a", "libmp3lame", "-b:a", "64k", mp3], { stdio: "pipe" });
    } catch {
      skipped.push("package: real MP3 (ffmpeg or libmp3lame not available)");
      return;
    }
    const bytes = new Uint8Array(readFileSync(mp3));
    const measured = await measureAudioMsNode("narration.mp3", bytes);
    assert.ok(measured !== null && Math.abs(measured - 3000) < 120, `measured ${measured} ms for a 3000 ms MP3`);
    const doc = { schemaVersion: "1.0.0", projectId: "mp3-test", title: "mp3", language: "en", audio: { file: "narration.mp3", durationMs: measured as number }, segments: [{ id: "001", startMs: 0, endMs: 2500, text: "Hello" }] };
    const report = await importIt(asPackage({ "narration.mp3": bytes, "timing.json": JSON.stringify(doc) }));
    assert.ok(report.ok, JSON.stringify(report.issues));
    assert.equal(report.audioFile, "narration.mp3");
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test("package: WAV header parsing measures exact lengths", () => {
  for (const ms of [250, 1000, 12345, 60000]) {
    assert.equal(wavDurationMs(silence(ms)), ms);
  }
  assert.equal(wavDurationMs(enc("RIFF....nope")), null);
});

test("examples: the documented JSON + SRT + VTT form a package that imports with no errors or warnings", async () => {
  const read = (p: string) => readFileSync(join(root, p));
  const files = asPackage({
    "timing.json": new Uint8Array(read("examples/narration/example-narration.json")),
    "captions.srt": new Uint8Array(read("examples/narration/example-captions.srt")),
    "captions.vtt": new Uint8Array(read("examples/narration/example-captions.vtt")),
    "narration.wav": silence(21000),
  });
  const report = await importIt(files);
  assert.ok(report.ok, JSON.stringify(report.issues));
  assert.deepEqual(report.issues, []);
  assert.equal(report.narration?.segments.length, 5);
  // The SRT-only and VTT-only forms of the same example give the same phrase timing.
  for (const sub of ["captions.srt", "captions.vtt"]) {
    const only = await importIt(asPackage({ "narration.wav": silence(21000), [sub]: new Uint8Array(read(`examples/narration/example-${sub}`)) }));
    assert.ok(only.ok, sub);
    assert.deepEqual(only.narration?.segments.map((x) => [x.startMs, x.endMs]), report.narration?.segments.map((x) => [x.startMs, x.endMs]), sub);
  }
});

test("fixture: deterministic, byte-identical on every run, and labelled synthetic everywhere", () => {
  const a = fixture();
  const b = fixture();
  assert.deepEqual([...a.files.keys()], [...b.files.keys()]);
  for (const [name, bytes] of a.files) {
    assert.equal(crc32(bytes), crc32(b.files.get(name) as Uint8Array), `${name} is identical`);
  }
  assert.equal(a.document.audio.metadata?.synthetic, true);
  assert.match(new TextDecoder().decode(a.files.get("script.txt")), /^SYNTHETIC/);
  assert.match(a.document.title, /SYNTHETIC/);
});

/* ═══════════════ ZIP safety ═══════════════ */

const zipCode = (buf: Uint8Array, limits?: Parameters<typeof readZip>[1]): string => {
  try {
    readZip(buf, limits);
  } catch (e) {
    assert.ok(e instanceof ZipError, `unexpected error type: ${String(e)}`);
    return e.code;
  }
  return "accepted";
};
const one = (hack: ZipEntryInput["hack"] & object, name = "timing.json", data = enc("{}")): Buffer => writeZip([{ name, data, hack }]);

test("zip: a valid archive round-trips byte for byte (deflate and store)", () => {
  const files = [{ name: "a.txt", data: enc("hello"), method: "store" as const }, { name: "dir/b.bin", data: new Uint8Array(5000).fill(7) }];
  const out = readZip(writeZip(files));
  assert.deepEqual([...out.keys()], ["a.txt", "dir/b.bin"]);
  assert.equal(new TextDecoder().decode(out.get("a.txt")), "hello");
  assert.equal(out.get("dir/b.bin")?.length, 5000);
});

test("zip: rejects path traversal, absolute paths, backslashes and drive letters", () => {
  for (const name of ["../evil.txt", "a/../../evil.txt", "/etc/passwd", "a\\b.txt", "C:/x.txt", "a//b.txt"]) {
    assert.equal(zipCode(writeZip([{ name, data: enc("x") }])), "unsafe-path", name);
  }
});

test("zip: rejects symlink entries, encrypted entries and unsupported compression", () => {
  assert.equal(zipCode(one({ externalAttr: (0o120777 << 16) >>> 0 })), "symlink-entry");
  assert.equal(zipCode(one({ flags: 1 })), "encrypted-entry");
  assert.equal(zipCode(one({ methodCode: 99 })), "unsupported-compression");
});

test("zip: enforces entry-count, per-file and total-size limits", () => {
  const four = writeZip([1, 2, 3, 4].map((n) => ({ name: `f${n}.txt`, data: enc("0123456789") })));
  assert.equal(zipCode(four, { maxEntries: 3, maxFileBytes: 1e6, maxTotalBytes: 1e6 }), "too-many-entries");
  assert.equal(zipCode(four, { maxEntries: 10, maxFileBytes: 9, maxTotalBytes: 1e6 }), "file-too-large");
  assert.equal(zipCode(four, { maxEntries: 10, maxFileBytes: 100, maxTotalBytes: 30 }), "archive-too-large");
  assert.equal(zipCode(four, { maxEntries: 10, maxFileBytes: 100, maxTotalBytes: 40 }), "accepted");
});

test("zip: truncated, empty and garbage archives are malformed", () => {
  const good = writeZip([{ name: "a.txt", data: enc("hello world") }]);
  assert.equal(zipCode(good.subarray(0, good.length - 10)), "malformed-zip");
  assert.equal(zipCode(good.subarray(0, 20)), "malformed-zip");
  assert.equal(zipCode(new Uint8Array(0)), "malformed-zip");
  assert.equal(zipCode(enc("PK this is not a zip file at all")), "malformed-zip");
});

test("zip: CRC mismatch, duplicate names and a local/central name mismatch are rejected", () => {
  assert.equal(zipCode(one({ crc: 12345 })), "crc-mismatch");
  assert.equal(zipCode(writeZip([{ name: "a.txt", data: enc("1") }, { name: "a.txt", data: enc("2") }])), "duplicate-entry");
  assert.equal(zipCode(one({ localName: "other.json" })), "malformed-zip");
});

test("zip: a decompression bomb is stopped at the declared size instead of being inflated", () => {
  const big = new Uint8Array(30 * 1024 * 1024); // 30 MiB of zeros deflates to a few KiB
  const bomb = writeZip([{ name: "bomb.bin", data: big, hack: { declaredSize: 100 } }]);
  assert.ok(bomb.length < 100000, "the archive itself is small");
  const code = zipCode(bomb);
  assert.notEqual(code, "accepted");
  // And with an honest declared size above the limit, the limit wins before inflating.
  assert.equal(zipCode(writeZip([{ name: "big.bin", data: big }]), { maxEntries: 10, maxFileBytes: 1024 * 1024, maxTotalBytes: 1e9 }), "file-too-large");
});

test("zip: ZIP64 archives are refused with a clear error", () => {
  const buf = Buffer.from(writeZip([{ name: "a.txt", data: enc("x") }]));
  buf.writeUInt32LE(0xffffffff, buf.length - 6); // central directory offset = ZIP64 marker
  assert.equal(zipCode(buf), "zip64-unsupported");
});

test("zip: an archive that declares a smaller size than it inflates to is rejected", () => {
  const data = enc("hello world, this is longer than declared");
  const payload = deflateRawSync(data);
  assert.ok(payload.length > 0);
  assert.notEqual(zipCode(one({ declaredSize: 5 }, "x.txt", data)), "accepted");
});

/* ═══════════════ timeline, lookups and bindings ═══════════════ */

const timelineOf = (fps = 30, introMs = 0) => buildTimeline(fixtureNarration(), { fps, introMs, audioSrc: "videos/fixture-narration/narration.wav", audioAvailable: true, measuredAudioMs: FIXTURE_AUDIO_MS });

test("timeline: segment frames come from absolute timestamps and the intro shifts everything equally", () => {
  const t0 = timelineOf(30, 0);
  const s002 = t0.segments.find((s) => s.id === "002");
  assert.deepEqual([s002?.from, s002?.to], [msToFrames(3600, 30), msToFrames(6400, 30)]);
  const t1 = timelineOf(30, 1000);
  for (let i = 0; i < t0.segments.length; i++) {
    assert.equal(t1.segments[i].from - t0.segments[i].from, 30, "1 s intro = 30 frames, for every segment");
    assert.equal(t1.segments[i].startMs - t0.segments[i].startMs, 1000);
  }
  assert.equal(t1.pauses[0].from - t0.pauses[0].from, 30);
  assert.equal(t1.endMs, 1000 + FIXTURE_AUDIO_MS);
  assert.equal(t1.synthetic, true);
});

test("timeline: other frame rates keep the same real time (24, 25, 50, 60 fps)", () => {
  for (const fps of [24, 25, 50, 60]) {
    const t = timelineOf(fps);
    for (const s of t.segments) {
      assert.equal(s.from, msToFrames(s.startMs, fps));
      assert.ok(Math.abs((s.from / fps) * 1000 - s.startMs) <= 500 / fps + 1e-9, `${fps} fps segment ${s.id} within half a frame`);
    }
  }
});

test("timeline: active segment lookup at the first frame, every edge, the gap and the last frame", () => {
  const t = timelineOf();
  const seg = (f: number) => segmentAtFrame(t, f)?.id ?? null;
  assert.equal(seg(0), "001");
  const s2 = t.segments[1];
  assert.equal(seg(s2.from - 1), null, "the gap between 001 and 002");
  assert.equal(seg(s2.from), "002", "starts exactly on its first frame");
  assert.equal(seg(s2.to - 1), "002");
  assert.equal(seg(s2.to), null, "end is exclusive");
  const pause = t.pauses[0];
  assert.equal(seg(pause.from + 1), null, "nothing is active in the pause");
  assert.equal(pauseAtFrame(t, pause.from + 1)?.afterSegmentId, "003");
  assert.equal(pauseAtFrame(t, pause.to), null);
  const last = t.segments[t.segments.length - 1];
  assert.equal(seg(last.to - 1), "006");
  assert.equal(seg(last.to), null);
  assert.equal(segmentProgress(last.from, last), 0);
  assert.ok(segmentProgress(last.to - 1, last) < 1);
  assert.equal(segmentProgress(last.to + 99, last), 1, "progress clamps");
});

test("timeline: scene boundaries follow the first and last segment of each scene", () => {
  const t = timelineOf();
  assert.deepEqual(t.scenes.map((s) => [s.sceneId, s.startMs, s.endMs]), [["intro", 0, 6400], ["client", 7400, 10800], ["server", 12000, 18600], ["wrap", 19400, 22000]]);
  assert.deepEqual(t.scenes[0].segmentIds, ["001", "002"]);
});

test("sync: the caption lookup in milliseconds and the segment lookup in frames never differ by more than one frame at an edge", () => {
  const n = fixtureNarration();
  const cues = narrationToCues(n);
  const t = timelineOf();
  let disagreements = 0;
  for (let f = 0; f < 700; f++) {
    const ms = (f / 30) * 1000; // exactly what SubtitleOverlay does
    const cue = activeCue(cues, ms);
    const seg = segmentAtFrame(t, f);
    if ((cue?.id ?? null) !== (seg ? cues[seg.index].id : null)) {
      disagreements++;
      const nearEdge = t.segments.some((s) => Math.abs(f - s.from) <= 1 || Math.abs(f - s.to) <= 1);
      assert.ok(nearEdge, `frame ${f} disagrees away from a segment edge`);
    }
  }
  assert.ok(disagreements <= 2 * t.segments.length, `${disagreements} edge frames differ`);
});

test("sync: captions keep Khmer/English text exactly, honour captionText, and only carry real words", () => {
  const n = clone(fixtureNarration());
  const cues = narrationToCues(n, 0);
  assert.equal(cues[1].text, "Client ផ្ញើ request ទៅ Server", "mixed text is untouched");
  assert.equal(cues[1].words?.length, 5, "real word timing is carried");
  assert.equal(cues[0].words, undefined, "no word timing, none invented");
  n.segments[1].captionText = "Client sends a request";
  const withCaption = narrationToCues(n, 0);
  assert.equal(withCaption[1].text, "Client sends a request");
  assert.equal(withCaption[1].words, undefined, "word highlight is off when the caption differs from the spoken text");
  assert.equal(narrationToCues(n, 500)[0].startMs, 500, "the intro offset shifts the captions");
});

test("sync: highlighted words keep the spacing of the caption text (Khmer, English and mixed)", () => {
  const words = (parts: string[]) => parts.map((text) => ({ text }));
  const gapsOf = (text: string, parts: string[]) => wordGaps(text, words(parts));
  assert.deepEqual(gapsOf("Client ផ្ញើ request ទៅ Server", ["Client", "ផ្ញើ", "request", "ទៅ", "Server"]), ["", " ", " ", " ", " "]);
  assert.deepEqual(gapsOf("ទិន្នន័យ", ["ទិន្នន័យ"]), [""]);
  assert.deepEqual(gapsOf("Hello, world!", ["Hello", "world"]), ["", ", "], "punctuation between words is kept");
  assert.deepEqual(gapsOf("សួស្តី Client", ["សួស្តី", "Client"]).join("|"), "| ");
  // Words that cannot be located in the text fall back to a space unless both sides are Khmer.
  assert.deepEqual(gapsOf("abc", ["x", "y"]), ["", " "]);
});

test("bindings: segment edges, offsets, durations and word anchors", () => {
  const t = timelineOf();
  const s = t.segments[1];
  const start = resolveBinding(t, { segment: "002" });
  assert.deepEqual([start.found, start.basis, start.from, start.to], [true, "segment", s.from, s.to]);
  assert.equal(resolveBinding(t, { segment: "002", anchor: "end" }).startMs, 6400);
  const shifted = resolveBinding(t, { segment: "002", offsetMs: -200, durationMs: 500 });
  assert.equal(shifted.startMs, 3400);
  assert.equal(shifted.endMs, 3900);
  const word = resolveBinding(t, { segment: "002", word: "request" });
  assert.equal(word.basis, "word");
  assert.equal(word.startMs, 3600 + 2 * 560, "the real start of the third word");
  assert.equal(resolveBinding(t, { segment: "002", word: 2 }).startMs, word.startMs, "by index or by text");
});

test("bindings: a word without real timing falls back to the segment edge and says so; unknown segments are never guessed", () => {
  const t = timelineOf();
  const fallback = resolveBinding(t, { segment: "004", word: "request" });
  assert.equal(fallback.basis, "segment-fallback");
  assert.equal(fallback.startMs, 12000);
  const missing = resolveBinding(t, { segment: "nope" });
  assert.deepEqual([missing.found, missing.basis], [false, "missing"]);
  assert.deepEqual(unresolvedBindings(t, { ok: { segment: "001" }, bad: { segment: "zzz" } }), ['bad (segment "zzz")']);
  assert.deepEqual(unresolvedBindings(t, fixtureEvents), [], "every event of the fixture video resolves against the fixture package");
});

/* ═══════════════ presenter sync ═══════════════ */

test("presenter: reactions are placed at their segments and not on every sentence", () => {
  const t = timelineOf();
  const plan = buildPresenterPlan(t, fixtureReactions, { visibleFrom: { segment: "001" } });
  assert.deepEqual(plan.skipped, []);
  assert.deepEqual(plan.timeline.map((k) => k.at), ["001", "003", "004", "006"].map((id) => t.segments.find((s) => s.id === id)?.from));
  assert.ok(plan.timeline.length < t.segments.length, "fewer reactions than sentences");
  assert.equal(plan.enterAt, 0);
  assert.deepEqual(plan.timeline[2].pointAt, { x: 790, y: 600 });
});

test("presenter: repeats, too-quick changes and unknown segments are skipped and reported, never silently dropped", () => {
  const t = timelineOf();
  const plan = buildPresenterPlan(t, [
    { segment: "001", pose: "thinking" },
    { segment: "002", pose: "explaining" },
    { segment: "003", pose: "explaining" },
    { segment: "004", pose: "thinking" },
    { segment: "nope", pose: "confident" },
    { segment: "005" },
  ], { minHoldMs: 4000 });
  const reasons = plan.skipped.map((s) => s.reason);
  assert.ok(reasons.some((r) => r.includes("only")), "002 comes too soon after 001");
  assert.ok(reasons.some((r) => r.includes("does not exist")));
  assert.ok(reasons.some((r) => r.includes("needs a pose")));
  assert.ok(plan.timeline.length >= 1 && plan.timeline[0].pose === "thinking", "the first rule always applies");
});

test("presenter: appearance and exit follow the narration, and the intro offset moves them", () => {
  const t = timelineOf(30, 600);
  const plan = buildPresenterPlan(t, fixtureReactions, { visibleFrom: { segment: "002" }, visibleUntil: { segment: "006", offsetMs: -500 } });
  assert.equal(plan.enterAt, t.segments[1].from);
  assert.equal(plan.exitAt, msToFrames(19400 + 600 - 500, 30));
});

/* ═══════════════ dynamic duration ═══════════════ */

test("duration: audio + intro + tail + outro, rounded up, with the last animation never cut off", () => {
  const base = { fps: 30, audioDurationMs: 30000, lastSegmentEndMs: 29000 };
  assert.equal(computeNarrationDuration(base).totalFrames, 918, "30 s + 0.6 s tail");
  assert.equal(computeNarrationDuration({ ...base, tailMs: 0 }).totalFrames, 900);
  assert.equal(computeNarrationDuration({ ...base, tailMs: 0, audioDurationMs: 30001, lastSegmentEndMs: 30001 }).totalFrames, 901, "rounds up");
  assert.equal(computeNarrationDuration({ ...base, introMs: 2000, outroMs: 1000 }).totalFrames, 918 + 60 + 30);
  assert.equal(computeNarrationDuration({ ...base, animationEndMs: 40000 }).totalFrames, 1200, "a late animation extends the video");
  assert.equal(computeNarrationDuration({ ...base, audioDurationMs: 28000, lastSegmentEndMs: 29000 }).narrationEndMs, 29000, "a segment past the audio still counts");
  assert.equal(computeNarrationDuration({ ...base, lastPauseEndMs: 31000 }).narrationEndMs, 31000, "a trailing pause counts");
});

const longNarration = (totalMs: number): NormalizedNarration => {
  const segments = [];
  for (let i = 0, t = 500; t + 4000 <= totalMs; i++, t += 5000) {
    segments.push({ id: String(i + 1).padStart(4, "0"), sceneId: `s${Math.floor(i / 4)}`, startMs: t, endMs: t + 4000, text: `Segment ${i + 1} ខ្មែរ English` });
  }
  const doc: NarrationDocument = { schemaVersion: "1.0.0", projectId: "long-test", title: "long", language: "mixed", audio: { file: "narration.wav", durationMs: totalMs }, segments };
  const result = validateNarrationDocument(doc);
  assert.ok(result.document, JSON.stringify(result.issues.filter((i) => i.severity === "error")));
  return normalizeContract(result).narration as NormalizedNarration;
};
const configFor = (n: NormalizedNarration, extra: Partial<VideoConfig> = {}): VideoConfig => {
  const ids = [...new Set(n.segments.map((s) => s.sceneId as string))];
  return {
    id: "long", title: "long", description: "", width: 1080, height: 1920, fps: 30, theme: defaultTheme, outputFileName: "l.mp4",
    scenes: ids.map((id, i) => ({ id, name: id, type: "x", durationSec: 5, ...(i < ids.length - 1 ? { transitionOut: { kind: "fade" as const, durationInFrames: 18 } } : {}) })),
    narration: { package: "videos/long-test" },
    ...extra,
  };
};
const resolveWith = (config: VideoConfig, narration: NormalizedNarration, measuredAudioMs: number | null = narration.audio.durationMs) =>
  buildResolvedVideo(config, { narration: { document: narration, measuredAudioMs, audioSrc: "videos/long-test/narration.wav" } as LoadedNarrationPackage, narrationDurationSec: null, narrationMissing: false, manifest: null, sceneAudio: {}, trackCues: config.captions?.cues ?? [], sceneCues: {}, musicAvailable: false, soundEffectsAvailable: [], warnings: [] });

for (const seconds of [15, 30, 60, 120, 180, 600, 3 * 3600]) {
  test(`duration: a ${seconds} s narration gives a composition of exactly ceil((audio + tail) × fps), nothing truncated, scenes in order`, () => {
    const n = longNarration(seconds * 1000);
    const resolved = resolveWith(configFor(n), n);
    const expected = Math.ceil(((seconds * 1000 + 600) * 30) / 1000);
    assert.equal(resolved.durationInFrames, expected);
    const timeline = resolved.narration;
    assert.ok(timeline);
    const lastSeg = timeline.segments[timeline.segments.length - 1];
    assert.ok(lastSeg.to <= resolved.durationInFrames, "the last segment fits inside the video");
    assert.ok((resolved.durationInFrames / 30) * 1000 >= seconds * 1000, "the whole audio fits inside the video");
    let previous = -1;
    for (const scene of resolved.scenes) {
      assert.ok(scene.fromFrame > previous, "scenes start in order");
      previous = scene.fromFrame;
    }
    assert.equal(resolved.scenes[0].fromFrame, 0);
    // No drift: the first frame of the last segment equals the absolute conversion, however long the video.
    assert.equal(lastSeg.from, msToFrames(lastSeg.startMs, 30));
  });
}

test("duration: a forced durationInFrames can extend the video but never cuts the narration", () => {
  const n = longNarration(60000);
  const short = resolveWith(configFor(n, { durationInFrames: 300 }), n);
  assert.ok(short.durationInFrames >= Math.ceil((60000 * 30) / 1000), "narration is kept whole");
  assert.ok(short.warnings.some((w) => w.includes("shorter than the narration")));
  const longer = resolveWith(configFor(n, { durationInFrames: 5000 }), n);
  assert.equal(longer.durationInFrames, 5000);
});

test("duration: intro and outro are added on top of the audio and the audio is never retimed", () => {
  const n = longNarration(30000);
  const config = configFor(n);
  config.narration = { package: "videos/long-test", introSec: 2, outroSec: 1.5, tailSec: 0.6 };
  const resolved = resolveWith(config, n);
  assert.equal(resolved.durationInFrames, Math.ceil(((2000 + 30000 + 600 + 1500) * 30) / 1000));
  assert.equal(resolved.narration?.introMs, 2000);
  assert.equal(resolved.narration?.audioDurationMs, 30000, "the audio length is exactly what was measured");
  assert.equal(resolved.narration?.segments[0].startMs, 500 + 2000);
});

test("duration: a late narration-driven animation extends the video instead of being cut off", () => {
  const n = longNarration(20000);
  const t = buildTimeline(n, { fps: 30 });
  const last = t.segments[t.segments.length - 1].id;
  const config = configFor(n);
  config.narration = { package: "videos/long-test", events: { late: { segment: last, anchor: "end", durationMs: 5000 } } };
  const events = config.narration.events ?? {};
  assert.equal(latestBindingEndMs(t, events), t.segments[t.segments.length - 1].endMs + 5000);
  assert.equal(resolveWith(config, n).durationInFrames, Math.ceil(((t.segments[t.segments.length - 1].endMs + 5000) * 30) / 1000));
});

test("duration: a missing audio file gives a silent preview with the timing of timing.json and says so", () => {
  const n = longNarration(30000);
  const resolved = resolveWith(configFor(n), n, null);
  assert.equal(resolved.audioStatus, "awaiting");
  assert.equal(resolved.narration?.audioAvailable, false);
  assert.equal(resolved.durationInFrames, Math.ceil(((30000 + 600) * 30) / 1000), "declared duration is used");
});

test("duration: explicit captions win over the package captions, with a warning; unknown scene ids are reported", () => {
  const n = longNarration(30000);
  const config = configFor(n, { captions: { language: "en", cues: [{ id: "x", text: "custom", startMs: 0, endMs: 1000, timing: "actual" }] } });
  const resolved = resolveWith(config, n);
  assert.equal(resolved.cues.length, 1);
  assert.ok(resolved.warnings.some((w) => w.includes("used instead of the captions in the narration package")));
  const withoutScene = configFor(n);
  withoutScene.scenes = withoutScene.scenes.slice(1);
  assert.ok(resolveWith(withoutScene, n).warnings.some((w) => w.includes('has no scene with that id')));
});

test("duration: the fixture video resolves its scenes, captions and length from the package", () => {
  const n = fixtureNarration();
  const resolved = buildResolvedVideo(fixtureConfig, { narration: { document: n, measuredAudioMs: FIXTURE_AUDIO_MS, audioSrc: "videos/fixture-narration/narration.wav" }, narrationDurationSec: null, narrationMissing: false, manifest: null, sceneAudio: {}, trackCues: [], sceneCues: {}, musicAvailable: false, soundEffectsAvailable: [], warnings: [] });
  assert.deepEqual(resolved.scenes.map((s) => s.id), ["intro", "client", "server", "wrap"]);
  assert.equal(resolved.durationInFrames, Math.ceil(((FIXTURE_AUDIO_MS + 800) * 30) / 1000));
  assert.equal(resolved.cues.length, 6);
  assert.equal(resolved.audioStatus, "actual");
  assert.ok(resolved.narration?.synthetic);
});

/* ═══════════════ backward compatibility ═══════════════ */

const legacyInput = { narrationDurationSec: null, narrationMissing: false, manifest: null, sceneAudio: {}, trackCues: [], sceneCues: {}, musicAvailable: false, soundEffectsAvailable: [], warnings: [] };

test("compat: Demo V2 is unchanged (1320 frames, same scene starts, no narration package)", () => {
  const resolved = buildResolvedVideo(demoV2Config, { ...legacyInput, trackCues: demoV2Cues });
  assert.equal(resolved.durationInFrames, 1320);
  assert.deepEqual(resolved.scenes.map((s) => s.fromFrame), [0, 150, 390, 630, 855, 1110]);
  assert.deepEqual(Object.values(demoV2SceneStarts), [0, 150, 390, 630, 855, 1110]);
  assert.equal(resolved.narration, undefined);
  assert.equal(resolved.cues.length, 11);
  for (const cue of demoV2Cues) {
    const mid = Math.floor((((cue.startMs + cue.endMs) / 2) * 30) / 1000);
    assert.equal(activeCue(resolved.cues, (mid / 30) * 1000)?.id, cue.id, `cue ${cue.id} is shown mid-way`);
  }
});

test("compat: the legacy narration.file + manifest path still drives scene timing and length", () => {
  const config: VideoConfig = { ...demoV2Config, narration: { file: "videos/x/narration.wav" } };
  const manifest = { timing: "actual" as const, scenes: demoV2Config.scenes.map((s, i) => ({ id: s.id, startSec: i * 10, endSec: i * 10 + 10 })) };
  const resolved = buildResolvedVideo(config, { ...legacyInput, narrationDurationSec: 60, manifest });
  assert.equal(resolved.narration, undefined, "legacy mode builds no package timeline");
  assert.ok(resolved.durationInFrames >= 60 * 30);
  assert.equal(resolved.audioStatus, "actual");
});

test("compat: legacy caption JSON in seconds still parses, and PORTRAIT stays 1080×1920 at 30 fps", () => {
  const cues = parseTimingJson([{ text: "Hi", start: 1, end: 2 }]);
  assert.deepEqual([cues[0].startMs, cues[0].endMs], [1000, 2000]);
  assert.deepEqual([PORTRAIT.width, PORTRAIT.height, PORTRAIT.fps], [1080, 1920, 30]);
  assert.equal(secondsToFrames(1.5, 30), 45);
});

test("compat: the old timing helpers are still exported from lib/timing", async () => {
  const timing = await import("../src/lib/timing");
  assert.equal(timing.secondsToFrames(2, 30), 60);
  assert.equal(timing.msToFrames(1000, 30), 30);
  assert.equal(timing.framesToSeconds(60, 30), 2);
});

/* ═══════════════ run ═══════════════ */

const main = async () => {
  for (const { name, fn } of queue) {
    try {
      await fn();
      passed += 1;
      console.log(`  ok  ${name}`);
    } catch (e) {
      failures.push(name);
      console.log(`  FAIL ${name}\n       ${(e as Error).message.split("\n").slice(0, 6).join("\n       ")}`);
    }
  }
  for (const s of skipped) {
    console.log(`  SKIPPED ${s}`);
  }
  console.log(`\n${passed} passed, ${failures.length} failed, ${skipped.length} skipped (of ${queue.length})`);
  if (failures.length > 0) {
    process.exit(1);
  }
};
void main();
