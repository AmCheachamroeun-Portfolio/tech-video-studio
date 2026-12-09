# Components

All animation is driven by `useCurrentFrame`; no CSS transitions, so renders are deterministic.

## Animation helpers (`src/lib/animation.ts`)
`easings`, `progress`, `settle` (spring), `stagger`, `directionVector`, `pointAlong`, `pointsToPath`, `pathLength`, `clamp`.

## Wrappers (`components/animation`)
`Appear`, `Reveal`, `Stagger`, `Camera` (pan/zoom).

## Technical objects (`components/diagrams/nodes.tsx`)
`BrowserWindow`, `ServerNode`, `DatabaseNode`, `ClientDevice`, `MobileDevice`, `ApiEndpoint`, `CloudService`, `CacheNode`, `MessageQueue`, `ContainerNode`, `Terminal`, `CodeEditor`, `NetworkNode`, `FileDocument`, `AuthToken`.

## Data flow (`components/diagrams/flow.tsx`)
`Connection`, `DataPacket`, `RequestResponse`, `StatusBadge`, `DataTransform`, `ProcessingLanes`.

## Educational
`TopicTitle`, `KeywordChips`, `QuestionHook`, `ConceptDefinition`, `ProgressBar`, `CodeHighlight`, `ComparisonLayout`, `StepList`, `ArchitectureDiagram`, `Takeaway`, `SummaryList`, `ProgressIndicator`.

## Text
`Txt` auto-detects Khmer (Kantumruy Pro, line height ≥ 1.6, no letter spacing); `Highlight`, `AnimatedText`.

## Engine
`TechVideo` lays scenes out with `TransitionSeries`, adds background, subtitles, audio and progress.

## Subtitles and audio
`SubtitleOverlay`, `NarrationTrack`, `SceneAudio`, `BackgroundMusic` (default volume 0.12, ducking), `SoundEffects`, `AudioStatusBadge` (Studio only).

## Theme
`defaultTheme`: background #FAF9F6, ink #1B1F24, blue #2563EB, teal #0E9F8E, orange #EE7B1C.
