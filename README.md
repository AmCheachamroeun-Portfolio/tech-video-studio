# Tech Video Studio

A reusable Remotion system for 9:16 (1080×1920, 30 fps) Khmer and English technology explainer videos for Reels, TikTok and Shorts.

It is a toolbox, not a single video: animated technical objects (browser, server, database, API…), educational layouts, a subtitle system, a presenter character, an audio layer and a typed config. Two silent demos show it working:

- `TechStudioDemoV2` — "How an API Works", about 44 s, **Mint & Emerald** theme, your personal presenter, new captions (the current reference).
- `TechStudioDemo` — the original 15 s V1 demo, kept for comparison (light theme, dark caption pill).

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
| `npm run render:demo:v2` | Render `out/tech-studio-demo-v2.mp4` (H.264) |
| `npm run probe:demo:v2` | ffprobe check of that file (1080×1920, 30 fps, ~44 s) |
| `npm run render:doctor` | Diagnose a failing render ("Target closed") on your machine |
| `npm run render:demo` | Render the V1 demo `out/tech-studio-demo.mp4` |
| `npm run render -- <CompositionId> out/<name>.mp4` | Render any composition |
| `npm run still -- <CompositionId> out/frame.png --frame=60` | Render one frame |
| `npm run typecheck` | `tsc` |
| `npm run lint` | `eslint src` and `tsc` |
| `npm run verify:assets` | Check fonts, licences, audio files, manifests, `.gitignore` |
| `npm run probe -- out/x.mp4 --size 1080x1920 --fps 30 --seconds 15` | ffprobe report and checks |
| `npm run test:logic` | Pure-logic tests (layout, presenter, timing, captions, resolver) |
| `npm run test:narration` | Narration contract, importer, ZIP safety, frames, sync and duration tests |
| `npm run test` | Both test suites |
| `npm run check` | lint + all tests + asset check |
| `npm run narration:import -- <folder\|zip>` | Validate and import a narration package into `public/videos/<id>/` (`--dry-run`, `--force`, `--id`) |
| `npm run narration:fixture` | Generate and import the SYNTHETIC test package `fixture-narration` (composition `NarrationFixture`) |
| `npm run new-video -- <id> "Title"` | Scaffold a new video |

## Folder structure

```
src/
  Root.tsx                  registers compositions
  types/                    VideoConfig, SceneDefinition, CaptionCue, theme types
  config/                   theme, formats, font loading, ThemeContext
  lib/                      animation helpers, text/Khmer, timing, captions, captionFit, audio, resolver, layout, pacing
  components/
    animation/              Appear, Reveal, Stagger, Camera
    diagrams/               nodes (server, database…), flow (packets, request/response), data (table, JSON, user list)
    presenter/              Presenter, Character (placeholder), poses
    typography/             Txt (Khmer-aware), Highlight, TopicTitle, KeywordChips, CodeHighlight…
    layouts/                Background, SafeArea, ComparisonLayout, StepList, ArchitectureDiagram, Closing, TechVideo
    captions/               SubtitleOverlay
    audio/                  NarrationTrack, SceneAudio, BackgroundMusic, SoundEffects
  compositions/<id>/        one folder per video (config.ts, scenes.tsx, component)
public/
  fonts/                    Inter, Kantumruy Pro (Latin + Khmer), JetBrains Mono (OFL, with licences)
  videos/<id>/              per-video narration, subtitles, scene manifest (git-ignored)
  shared/                   shared music / sfx (git-ignored)
scripts/                    verify-assets, probe-video, new-video, render-doctor, selftest
docs/                       NARRATION.md, COMPONENTS.md, PRESENTER.md, AGENTS_SETUP.md
AGENTS.md CLAUDE.md GEMINI.md PROGRESS.md   agent instructions and handover
```

## Previews and themes

Open Studio, then pick a composition from the left list (`Demos` folder). In Studio, set `showSafeArea` to `true` in the props panel to see the safe-zone guides (safe rectangle, headline, stage, presenter and caption bands). They are Studio-only and never appear in a render.

The default theme is **Mint & Emerald** (`src/config/theme.ts`: pale mint, fine square grid, emerald and amber accents). The original theme is still available as `lightTheme`. To add a theme, add an object of the `Theme` type, register it in `themes`, and set `theme` in the video config. Colours come from `useTheme()`; never hard-code them in scenes.

## Layout safeguards

Vertical plan: headline 232–372, stage 380–1010, presenter 1010–1285, captions 1285–1450, with platform UI below ~1480. Scene geometry is data (`src/compositions/demoV2/geometry.ts`) and `npm run test:logic` checks that nothing overlaps or leaves the safe area, that the browser window fits its rows (the "Grace clipped" bug) and that captions fit two lines. Containers are sized from their content; `overflow: hidden` is not used to hide problems.

## Presenter

A host who reacts beside the diagram, using whole-pose changes timed to the scenes (no lip sync). **Your personal reaction pack is the default** (`public/presenters/personal/<pose>.png`, six transparent poses, git-ignored). Pointing is a diagonal up-right pose by default; an optional on-screen mirror gives up-left (`allowMirror`). The original anime-style placeholder is still available: set `presenter="anime"` (or `"none"`) on the composition, or change `defaultPresenterKind` in `src/config/presenters.ts`. If the personal files are missing (a fresh clone), the placeholder is shown instead of failing. Local setup, replacing or adding poses and image requirements: [docs/PRESENTER.md](docs/PRESENTER.md).

## Add a new video

1. `npm run new-video -- csr-vs-ssr "CSR vs SSR"` creates `src/compositions/csr-vs-ssr/` and `public/videos/csr-vs-ssr/`.
2. Edit its `config.ts`: scenes, captions, transitions.
3. Build scene components in `scenes.tsx` from the component library.
4. Register it in `src/Root.tsx` (the script prints the snippet).

## Narration, subtitles and sync

**Narration package (recommended, drives scene timing, captions and length):** the voice project exports `narration.wav` + `timing.json`; `npm run narration:import -- <folder-or-zip>`; set `narration: { package: "videos/<id>" }`. Specs: [docs/NARRATION_FORMAT.md](docs/NARRATION_FORMAT.md), [docs/VOICE_STUDIO_INTEGRATION.md](docs/VOICE_STUDIO_INTEGRATION.md), `schemas/narration.schema.json`, `examples/narration/`.

**Legacy files** (still supported), see [docs/NARRATION.md](docs/NARRATION.md). In short:

- Put `narration.wav` or `.mp3` in `public/videos/<id>/` and set `narration.file` in the config. The total duration is read from the file.
- Optional `subtitles.srt`, `.vtt` or `.json`, and `scenes.json` (scene start/end seconds).
- With no audio, the Studio shows an "awaiting audio" badge. It never appears in renders and no speech is faked.
- Word-by-word highlight happens only when the subtitle source has real word timestamps. Otherwise captions are sentence-level and marked as estimated.

Caption styles (`captions.variant`): `plain` (default: bold dark text, emerald keywords, no box), `marker` (keyword background), `pill` (light pill) and `dark` (V1 look). Captions stay in the lower-middle band, at most two lines.

## Export MP4

```bash
npm run render:demo:v2
npm run probe:demo:v2
```

The probe reports resolution, fps, duration and codec. Only treat a render as successful when `out/tech-studio-demo-v2.mp4` exists and the probe passes. `out/` and personal narration recordings are git-ignored.

## Switching AI agents

`AGENTS.md` is the single source of rules; `CLAUDE.md` and `GEMINI.md` point to it and `PROGRESS.md` carries the handover. Skills live in `.agents/skills/`. Details: [docs/AGENTS_SETUP.md](docs/AGENTS_SETUP.md).

## Components

See [docs/COMPONENTS.md](docs/COMPONENTS.md).

## Known limitations

- Rendering needs Remotion's headless Chrome. On the machine this was built with, a render failed with "Target closed" even for a trivial composition, and the cause was not found from the agent sandbox. Run `npm run render:doctor`: it checks the browser binary and your Node/macOS setup, retries with safer flags, and prints next steps (`npm run render:doctor -- --reinstall-browser`, `--browser-executable`, `--chrome-mode=chrome-for-testing`). Do not disable browser security to get around it.
- Demo V2 has **not** been rendered to an MP4 yet; it was only previewed in Studio. Its Khmer sample captions are estimates and need a native-speaker review.
- The personal presenter images come from a ~506 px-per-pose source sheet, so they are not high-resolution; the personal pack has no pointLeft, pointUp, happy or confused photos (neighbouring poses are used), and the up-left point is a mirror of the up-right photo.
- The self-tests (`npm run test:logic`) need the esbuild binary for your OS, so run `npm install` on your own machine.
- Duration of an audio file is read in the browser at render time; very unusual codecs may fail. WAV and MP3 are supported.
- Remotion Studio may show "Can't save default props" for the demo, because its config is passed as one nested object. Edit `config.ts` directly instead of using the Studio props panel.
- Khmer line breaking uses the browser's ICU word segmenter; check long Khmer sentences visually.
- No automatic speech alignment. Word-level timing must come from your voice tool.
- Components are plain React driven by `useCurrentFrame`; they do not use Remotion's editable-markup (`Interactive`) APIs.
