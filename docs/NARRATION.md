# Narration, timing and subtitles

> **Two ways to bring narration in.** The **narration package** (`narration.package`, one `timing.json` contract: scene sync, captions, presenter, dynamic length) is described in [NARRATION_FORMAT.md](NARRATION_FORMAT.md) and, for the exporter side, [VOICE_STUDIO_INTEGRATION.md](VOICE_STUDIO_INTEGRATION.md). This page documents the older file-by-file setup (`narration.file`, `scenes.json`, subtitle files), which keeps working unchanged. `npm run narration:import` converts legacy files into a package. For a personal or cloned voice, import with `--out public/private` (git-ignored).

## Folder

```
public/videos/<id>/
  narration.wav | narration.mp3     full narration (git-ignored)
  scenes.json                       optional scene timestamps
  subtitles.srt | .vtt | .json      optional captions
  scenes/<sceneId>.wav              optional per-scene audio
```

Audio files are git-ignored; commit only `.gitkeep` and `README.md`.

## Config

```ts
narration: { file: "videos/csr-vs-ssr/narration.wav", volume: 1, manifestFile: "videos/csr-vs-ssr/scenes.json", tailSec: 0.6 },
captions: { language: "km", file: "videos/csr-vs-ssr/subtitles.srt", keywords: ["SSR", "CSR"], maxCharsPerPage: 48 },
```

## Audio status

- `actual`: narration file found; duration measured.
- `awaiting`: narration configured but file missing. Studio shows a badge, renders stay silent. Nothing is synthesised.
- `silent`: no narration configured (the demo).

## Timing: actual vs estimated

Every scene and caption carries `timing: "actual" | "estimated"`.

- `scenes.json` (`{ durationSec?, scenes: [{ id, startSec, endSec }] }`) gives actual scene timing. The next scene starts exactly at its timestamp.
- Without it, scenes use their `durationSec` (estimated).
- Caption cues from SRT/VTT are `actual` for cue start/end. Long cues are split into pages that are marked `estimated`.
- Word highlighting needs a JSON file with a start/end for every word. If any word is missing or invalid, the whole set is dropped and no highlight is drawn. Word timing is never invented.

## Subtitle JSON

```json
[{ "id": "c1", "text": "Server ហៅ Database", "startMs": 0, "endMs": 1800,
   "words": [{ "text": "Server", "startMs": 0, "endMs": 600 }] }]
```

## Sync workflow

1. Record narration in your voice tool; export WAV/MP3 plus SRT and scene timestamps.
2. Drop them into `public/videos/<id>/`.
3. Set `narration` and `captions` in the config.
4. `npm run verify:assets`, then preview in Studio. The composition length follows the audio plus `tailSec`.
5. Render.

## Safe areas

Subtitles sit above the social-app UI: caption bottom offset 470 px, side margins 72/128 px. Use `<SafeAreaGuide />` in Studio to see them.
