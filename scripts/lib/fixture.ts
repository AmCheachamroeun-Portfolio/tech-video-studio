import { encodeWav } from "../../src/lib/narration/audioProbe";
import type { NarrationDocument, NarrationSegment, NarrationWord } from "../../src/lib/narration/types";
import { formatSrt, formatVtt } from "./subtitles";

/**
 * Deterministic SYNTHETIC narration package used to test the whole pipeline (import, captions,
 * presenter, scene timing, dynamic duration). The "audio" is generated test tones, not speech,
 * and every timestamp is made up for testing. It is labelled synthetic everywhere and must never
 * be mistaken for a real narration or used for a production video.
 */
export const FIXTURE_ID = "fixture-narration";
const SAMPLE_RATE = 16000;
export const FIXTURE_AUDIO_MS = 22500;

/** Evenly spaced words: obviously synthetic, only to exercise the word-highlight path. */
const evenWords = (parts: string[], startMs: number, endMs: number): NarrationWord[] => {
  const step = (endMs - startMs) / parts.length;
  return parts.map((text, i) => ({
    text,
    startMs: Math.round(startMs + i * step),
    endMs: Math.round(startMs + (i + 1) * step),
  }));
};

export const fixtureSegments = (): NarrationSegment[] => [
  { id: "001", sceneId: "intro", startMs: 0, endMs: 3200, text: "តើ API ដំណើរការយ៉ាងដូចម្តេច?", audioFile: "segments/001-intro.wav" },
  {
    id: "002",
    sceneId: "intro",
    startMs: 3600,
    endMs: 6400,
    text: "Client ផ្ញើ request ទៅ Server",
    words: evenWords(["Client", "ផ្ញើ", "request", "ទៅ", "Server"], 3600, 6400),
  },
  { id: "003", sceneId: "client", startMs: 7400, endMs: 10800, text: "Browser ជា Client ដែលសុំទិន្នន័យ" },
  { id: "004", sceneId: "server", startMs: 12000, endMs: 15600, text: "Server ទទួល request ហើយដំណើរការ" },
  {
    id: "005",
    sceneId: "server",
    startMs: 16000,
    endMs: 18600,
    text: "Response ត្រឡប់ទៅ Client វិញ",
    words: evenWords(["Response", "ត្រឡប់", "ទៅ", "Client", "វិញ"], 16000, 18600),
  },
  { id: "006", sceneId: "wrap", startMs: 19400, endMs: 22000, text: "One request, one response.", audioFile: "segments/006-wrap.wav" },
];

export const fixtureDocument = (): NarrationDocument => ({
  schemaVersion: "1.0.0",
  projectId: FIXTURE_ID,
  title: "Narration pipeline fixture (SYNTHETIC)",
  language: "mixed",
  audio: {
    file: "narration.wav",
    durationMs: FIXTURE_AUDIO_MS,
    metadata: { format: "wav", sampleRateHz: SAMPLE_RATE, channels: 1, bitDepth: 16, synthetic: true, generator: "scripts/lib/fixture.ts (sine tones)" },
  },
  segments: fixtureSegments(),
  pauses: [{ startMs: 10800, endMs: 12000, afterSegmentId: "003", reason: "let the diagram be read" }],
  generator: { name: "tech-video-studio fixture", version: "1.0.0" },
  extensions: { fixture: { synthetic: true, note: "Test tones and made-up timestamps. Not real narration; Khmer sample text is unreviewed." } },
});

/** Sine bursts at the segment times: a different pitch per scene so a listener can tell scenes apart. */
export const tonesWav = (segments: NarrationSegment[], durationMs: number, windowMs?: { startMs: number; endMs: number }): Uint8Array => {
  const from = windowMs?.startMs ?? 0;
  const total = Math.round(((windowMs ? windowMs.endMs - windowMs.startMs : durationMs) * SAMPLE_RATE) / 1000);
  const samples = new Int16Array(total);
  const pitches: Record<string, number> = { intro: 440, client: 523, server: 392, wrap: 659 };
  for (const seg of segments) {
    const hz = pitches[seg.sceneId ?? ""] ?? 440;
    const start = Math.round(((seg.startMs - from) * SAMPLE_RATE) / 1000);
    const end = Math.round(((seg.endMs - from) * SAMPLE_RATE) / 1000);
    const fade = Math.round(SAMPLE_RATE * 0.03);
    for (let i = Math.max(0, start); i < Math.min(total, end); i++) {
      const edge = Math.min(1, (i - start) / fade, (end - i) / fade);
      samples[i] = Math.round(Math.sin((2 * Math.PI * hz * i) / SAMPLE_RATE) * 0.18 * edge * 32767);
    }
  }
  return encodeWav(samples, SAMPLE_RATE);
};

export const fixtureScript = (segments: NarrationSegment[]): string =>
  ["SYNTHETIC TEST FIXTURE: test tones and made-up timestamps, not real narration.", "", ...segments.map((s) => `[${s.id}] ${s.text}`), ""].join("\n");

/** The complete package as virtual files. */
export const buildFixturePackage = (): { files: Map<string, Uint8Array>; document: NarrationDocument } => {
  const document = fixtureDocument();
  const enc = new TextEncoder();
  const files = new Map<string, Uint8Array>();
  files.set("timing.json", enc.encode(`${JSON.stringify(document, null, 2)}\n`));
  files.set("narration.wav", tonesWav(document.segments, FIXTURE_AUDIO_MS));
  files.set("captions.srt", enc.encode(formatSrt(document.segments)));
  files.set("captions.vtt", enc.encode(formatVtt(document.segments)));
  files.set("script.txt", enc.encode(fixtureScript(document.segments)));
  for (const seg of document.segments) {
    if (seg.audioFile) {
      files.set(seg.audioFile, tonesWav([seg], 0, { startMs: seg.startMs, endMs: seg.endMs }));
    }
  }
  return { files, document };
};
