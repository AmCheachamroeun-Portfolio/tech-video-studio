# Components

All animation is driven by `useCurrentFrame`; no CSS transitions, so renders are deterministic.

## Animation helpers (`src/lib/animation.ts`)
`easings`, `progress`, `settle` (spring), `stagger`, `directionVector`, `pointAlong`, `pointsToPath`, `pathLength`, `clamp`.

## Wrappers (`components/animation`)
`Appear`, `Reveal`, `Stagger`, `Camera` (pan/zoom).

## Technical objects (`components/diagrams/nodes.tsx`)
`BrowserWindow`, `ServerNode`, `DatabaseNode`, `ClientDevice`, `MobileDevice`, `ApiEndpoint`, `CloudService`, `CacheNode`, `MessageQueue`, `ContainerNode`, `Terminal`, `CodeEditor`, `NetworkNode`, `FileDocument`, `AuthToken`.

## Data views (`components/diagrams/data.tsx`)
`UserListView` (skeleton → rows), `DataTable` (columns, row sweep, `dataTableHeight`), `JsonCard` (line-by-line reveal, `jsonCardHeight`). `BrowserWindow` is sized by `browserHeightFor(rows)` from `lib/layout.ts`.

## Data flow (`components/diagrams/flow.tsx`)
`Connection`, `DataPacket`, `RequestResponse`, `StatusBadge`, `DataTransform`, `ProcessingLanes`.

## Educational
`TopicTitle`, `KeywordChips`, `QuestionHook`, `ConceptDefinition`, `ProgressBar`, `CodeHighlight`, `ComparisonLayout`, `StepList`, `ArchitectureDiagram`, `Takeaway`, `SummaryList`, `ProgressIndicator`.

## Text
`Txt` auto-detects Khmer (Kantumruy Pro, line height ≥ 1.6, no letter spacing); `Highlight`, `AnimatedText`.

## Presenter (`components/presenter`)
`Presenter` (kind, timeline, side, scale, anchor, offset, visible, opacity, allowMirror, enter/exit, idle, image or SVG assets, bottom fade, automatic fallback), `Character` (anime placeholder), `resolvePose`, `poseToward`, `resolveAvailablePose`, `resolvePoseFile` (file + optional flip). Presenter packs and the default live in `src/config/presenters.ts`. See PRESENTER.md.

## Layout and pacing libraries
`lib/layout.ts`: `STAGE` bands, `safeRect`, `findOverlaps`, `contains`, `browserHeightFor`. `lib/pacing.ts`: `PACING` ranges, `DUR`. `lib/captionFit.ts`: `fitsTwoLines`. All covered by `scripts/selftest.ts`.

## Engine
`TechVideo` lays scenes out with `TransitionSeries`, adds background, an optional `overlay` (e.g. presenters), subtitles, audio and progress.

## Background (`components/layouts/Background.tsx`)
Variants `grid` (default, fine square grid + soft mint light), `perspective`, `dots`. Slow deterministic drift; no particles or glow.

## Subtitles and audio
`SubtitleOverlay` (variants `plain`, `marker`, `pill`, `dark`; word highlight only with real word timestamps), `NarrationTrack`, `SceneAudio`, `BackgroundMusic` (default volume 0.12, ducking), `SoundEffects`, `AudioStatusBadge` (Studio only).

## Theme
`defaultTheme` = Mint & Emerald: background #F1FAF6, near-white #FCFDFB, grid #C5E4D7, glow #C5EFDC, emerald #07876D, ink #17372E, secondary #59776B, surface #FFFFFF, success #059669, amber #D97706. `lightTheme` is the original palette. Registry: `themes` in `src/config/theme.ts`.

## Web illustrations (`components/web`)
For web-rendering topics, all colours from the theme. `Window` (browser window that moves and resizes), `ShopPage` (one shop with three products; wide and narrow layouts, per-part build-up, wired and unwired buttons, cart), `products` (the shared example data and drawings), `documents` (`CodeDoc` for HTML/JSON, `FileChip`, `flight`), `parts` (`Label`, `RenderBadge`, `StepFlow`, `SearchEngineBar`, `Cursor`, `ApiIllustration`), `miniApps` (dashboard, internal system, tasks, shop, news, public pages).

## Continuous-stage timing (`lib/keyframes.ts`)
`trackBox(frame, start, keys)` moves and resizes one element through the story; `track` does the same for a number; `between(frame, from, to)` fades something in and out.
