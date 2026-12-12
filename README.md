# Tech Video Studio

A reusable Remotion system for 9:16 (1080×1920, 30 fps) Khmer and English technology explainer videos for Reels, TikTok and Shorts.

It is a toolbox, not a single video: animated technical objects (browser, server, database, API…), educational layouts, a subtitle system, a presenter character, an audio layer and a typed config. Three demos show it working:

- `TechStudioDemoV3` — "How an API Works" **with real narration**: length, scene changes and captions follow the imported recording (see [Demo V3](#demo-v3-narrated)).
- `TechStudioDemoV2` — "How an API Works", about 44 s, **Mint & Emerald** theme, your personal presenter, new captions (silent; the approved visual reference).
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
| `npm run render:demo:v3` | Render `out/tech-studio-demo-v3.mp4` (H.264 + AAC) |
| `npm run probe:demo:v3` | ffprobe check of that file (1080×1920, 30 fps, audio present, audio/video within 100 ms) |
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
| `npm run test:v3` | Demo V3 tests (made-up data only) |
| `npm run test:csr` | CSR vs SSR continuity, timing, caption and layout tests |
| `npm run test` | All four test suites |
| `npm run captions:csr` | Split CSR vs SSR captions at real pauses |
| `npm run render:csr` / `probe:csr` | Render and check `out/csr-vs-ssr-v2.mp4` after preview approval |
| `npm run check` | lint + all tests + asset check |
| `npm run narration:import -- <folder\|zip>` | Validate and import a narration package into `public/videos/<id>/` (`--dry-run`, `--force`, `--id`) |
| `npm run narration:fixture` | Generate and import the SYNTHETIC test package `fixture-narration` (composition `NarrationFixture`) |
| `npm run new-video -- <id> "Title"` | Scaffold a new video |

## Why Do We Need Redis? (production video 002)

Import locally with `npm run narration:import -- narration/redis-explained-v2.zip --out public/private`. Run `npm run captions:redis` with NumPy available to python3, then `npm run test:redis`. On this Mac, use `PATH="/opt/homebrew/bin:$PATH" npm run captions:redis` if system Python lacks NumPy. Review [RedisExplained](http://localhost:3000/RedisExplained) in Studio with audio. V2 is the active private package. The channel name appears only in the outro. The 25 blocks drive seven sections on one continuous stage. After approval, render manually to `out/redis-explained.mp4` using the settings in PROGRESS.md.

## CSR vs SSR (production video 001)

Plain-language version: a 3½-minute Khmer lesson that follows one online shop, first built in the browser, then on the server. It is one continuous picture with no progress bar or chapters.

Composition `CSRvsSSR`, preview at `http://localhost:3000/CSRvsSSR` after `npm run studio`. The active V2 narration runs 3:31.021, with a 6,367-frame preview at 30 fps. Commands, files, caption method and review checklist: [docs/CSR_VS_SSR.md](docs/CSR_VS_SSR.md). Standards for every video: [docs/EDUCATIONAL_CONTENT_STANDARD.md](docs/EDUCATIONAL_CONTENT_STANDARD.md), [docs/VISUAL_STORYTELLING.md](docs/VISUAL_STORYTELLING.md).

## Demo V3 (narrated)

Plain-language version: your recording sets the clock. The studio reads when each sentence starts and ends, and changes the picture at those moments. Nothing in the video code stores a time.

```bash
# 1. import your private narration (once; add --force to replace)
npm run narration:import -- narration/tech-studio-demo-v3-2.zip --id tech-studio-demo-v3 --out public/private
# 2. preview: http://localhost:3000/TechStudioDemoV3
npm run studio
# 3. render and check
npm run render:demo:v3
npm run probe:demo:v3
```

| What | Where |
| --- | --- |
| Your ZIP (git-ignored) | `narration/` |
| Imported audio and timing (git-ignored) | `public/private/tech-studio-demo-v3/` |
| Storyboard: text, segment ids, cues, reactions, presenter | `src/compositions/demoV3/config.ts` |
| Composition, diagram, positions, timing plan | `src/compositions/demoV3/` |
| Rendered video (git-ignored) | `out/tech-studio-demo-v3.mp4` |

Scene starts are measured (from the recording). Movements *inside* a sentence are approximate (a fraction of the phrase), because the package has no word timing. Without the imported package (a fresh clone) V3 plays as a silent preview and shows an "awaiting audio" badge in Studio.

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
  private/<id>/             imported personal narration (whole folder git-ignored)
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

1. `npm run new-video -- my-topic "My Topic"` creates `src/compositions/my-topic/` and `public/videos/my-topic/`.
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

- **Demo V3 has not been rendered to an MP4 yet.** It was previewed and checked in Studio only.
- Demo V3's recording is quiet (about -32 LUFS; social apps commonly play around -14). The studio uses it unchanged.
- Demo V3's motion is designed for phrases of a few seconds; scenes under about 2.5 s squeeze it.
- On the owner's Mac, Remotion's own headless Chrome crashes with "Target closed", so `remotion.config.ts` renders with the installed Google Chrome there (cause and verification in `PROGRESS.md`). If a render still fails, run `npm run render:doctor`. Do not disable browser security to get around it.
- Demo V2 has **not** been rendered to an MP4 yet; it was only previewed in Studio. Its Khmer sample captions are estimates and need a native-speaker review.
- The personal presenter images come from a ~506 px-per-pose source sheet, so they are not high-resolution; the personal pack has no pointLeft, pointUp, happy or confused photos (neighbouring poses are used), and the up-left point is a mirror of the up-right photo.
- The self-tests (`npm run test:logic`) need the esbuild binary for your OS, so run `npm install` on your own machine.
- Duration of an audio file is read in the browser at render time; very unusual codecs may fail. WAV and MP3 are supported.
- Remotion Studio may show "Can't save default props" for the demo, because its config is passed as one nested object. Edit `config.ts` directly instead of using the Studio props panel.
- Khmer line breaking uses the browser's ICU word segmenter; check long Khmer sentences visually.
- No automatic speech alignment. Word-level timing must come from your voice tool.
- Components are plain React driven by `useCurrentFrame`; they do not use Remotion's editable-markup (`Interactive`) APIs.
