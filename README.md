# Tech Video Studio

A reusable Remotion system for 9:16 (1080×1920, 30 fps) Khmer and English technology explainer videos for Reels, TikTok and Shorts.

It is a toolbox, not a single video: animated technical objects (browser, server, database, API…), educational layouts, a subtitle system, an audio layer and a typed config. One demo composition, `TechStudioDemo` (about 15 s, silent), shows it working.

Plain-language version: you describe a video as a list of scenes in one config file. The studio lays out the timing, draws the scenes, adds subtitles, and (once you add a recording) plays your voice in sync.

## Requirements

- Node.js 18 or newer, npm
- `ffprobe` (part of ffmpeg) for `verify:assets` and `probe`; optional
- Remotion downloads its own headless Chrome the first time you render

## Start

```bash
npm install
npm run studio        # opens Remotion Studio at http://localhost:3000
```

Paths with spaces are fine; all scripts resolve paths from the project root.

## Commands

| Command | What it does |
| --- | --- |
| `npm run studio` | Live preview |
| `npm run compositions` | List registered compositions |
| `npm run render:demo` | Render `out/tech-studio-demo.mp4` |
| `npm run render -- <CompositionId> out/<name>.mp4` | Render any composition |
| `npm run still -- <CompositionId> out/frame.png --frame=60` | Render one frame |
| `npm run typecheck` | `tsc` |
| `npm run lint` | `eslint src` and `tsc` |
| `npm run verify:assets` | Check fonts, licences, audio files, manifests, `.gitignore` |
| `npm run probe -- out/x.mp4 --size 1080x1920 --fps 30 --seconds 15` | ffprobe report and checks |
| `npm run test:logic` | Pure-logic tests (timing, captions, resolver) |
| `npm run check` | lint + logic tests + asset check |
| `npm run new-video -- <id> "Title"` | Scaffold a new video |

## Folder structure

```
src/
  Root.tsx                  registers compositions
  types/                    VideoConfig, SceneDefinition, CaptionCue, theme types
  config/                   theme, formats, font loading, ThemeContext
  lib/                      animation helpers, text/Khmer, timing, captions, audio, resolver
  components/
    animation/              Appear, Reveal, Stagger, Camera
    diagrams/               nodes (server, database…), flow (packets, request/response)
    typography/             Txt (Khmer-aware), Highlight, TopicTitle, KeywordChips, CodeHighlight…
    layouts/                Background, SafeArea, ComparisonLayout, StepList, ArchitectureDiagram, Closing, TechVideo
    captions/               SubtitleOverlay
    audio/                  NarrationTrack, SceneAudio, BackgroundMusic, SoundEffects
  compositions/<id>/        one folder per video (config.ts, scenes.tsx, component)
public/
  fonts/                    Inter, Kantumruy Pro (Latin + Khmer), JetBrains Mono (OFL, with licences)
  videos/<id>/              per-video narration, subtitles, scene manifest (git-ignored)
  shared/                   shared music / sfx (git-ignored)
scripts/                    verify-assets, probe-video, new-video, selftest
docs/                       NARRATION.md, COMPONENTS.md
```

## Add a new video

1. `npm run new-video -- csr-vs-ssr "CSR vs SSR"` creates `src/compositions/csr-vs-ssr/` and `public/videos/csr-vs-ssr/`.
2. Edit its `config.ts`: scenes, captions, transitions.
3. Build scene components in `scenes.tsx` from the component library.
4. Register it in `src/Root.tsx` (the script prints the snippet).

## Narration, subtitles and sync

See [docs/NARRATION.md](docs/NARRATION.md). In short:

- Put `narration.wav` or `.mp3` in `public/videos/<id>/` and set `narration.file` in the config. The total duration is read from the file.
- Optional `subtitles.srt`, `.vtt` or `.json`, and `scenes.json` (scene start/end seconds).
- With no audio, the Studio shows an "awaiting audio" badge. It never appears in renders and no speech is faked.
- Word-by-word highlight happens only when the subtitle source has real word timestamps. Otherwise captions are sentence-level and marked as estimated.

## Export MP4

```bash
npm run render:demo
npm run probe -- out/tech-studio-demo.mp4 --size 1080x1920 --fps 30 --seconds 15
```

`out/` and personal narration recordings are git-ignored.

## Components

See [docs/COMPONENTS.md](docs/COMPONENTS.md).

## Known limitations

- Rendering needs Remotion's headless Chrome. If a render fails with "Target closed", reinstall it (delete `node_modules/.remotion` and render again) or point Remotion at your own Chrome with `Config.setBrowserExecutable(...)` in `remotion.config.ts`.
- Duration of an audio file is read in the browser at render time; very unusual codecs may fail. WAV and MP3 are supported.
- Remotion Studio may show "Can't save default props" for the demo, because its config is passed as one nested object. Edit `config.ts` directly instead of using the Studio props panel.
- Khmer line breaking uses the browser's ICU word segmenter; check long Khmer sentences visually.
- No automatic speech alignment. Word-level timing must come from your voice tool.
- Components are plain React driven by `useCurrentFrame`; they do not use Remotion's editable-markup (`Interactive`) APIs.
