# Visual storytelling

How the pictures carry an explanation. Reference implementation: `src/compositions/csrVsSsr/`. Content rules: [EDUCATIONAL_CONTENT_STANDARD.md](EDUCATIONAL_CONTENT_STANDARD.md).

## Continuity (required)

- **No progress UI of any kind:** no progress or segmented bars, chapter or scene counters, section numbers, percentages, timeline or slide navigation. `showProgress: false`, and do not import `ProgressIndicator` or `ProcessingLanes`.
- Narration sections and blocks are **synchronisation data only**. The end of a block, or a `។`, is not a reason to change the picture.
- Draw one stage on the global timeline. Components persist, move and resize; information is added to them.
- Keep places stable: the browser stays above, the server stays below.
- A quiet title may name the idea on screen. It never counts.
- No repeated clear-and-rebuild, no decorative fades, no animation without a purpose.

## Technique

- Positions are data (`geometry.ts`). Movement between them is `trackBox(frame, start, keys)` from `src/lib/keyframes.ts`; appear and disappear with `between(frame, from, to)`.
- Story timing is data (`timeline.ts`). Block starts and caption-page starts are **measured**. A fraction of a block is **choreography** and is never described as speech alignment.
- Spread the steps of a long block across it, so the picture neither runs ahead nor finishes early and freezes.
- Illustrations of timing (loading states, step lists) are labelled as concepts, with no numbers.

## Layout and breathing room (vertical explainers)

Tokens live in `src/config/spacing.ts`; use them in each video's `geometry.ts`. They are starting points, adapted per scene, not a grid to apply blindly.

| Region (1080×1920) | y |
|---|---|
| Title and context | 232–344 |
| Stage: diagrams and examples | 380–1324 |
| Captions (bottom edge fixed, lines grow upward) | up to 1620 |
| Platform UI, left empty | below 1620 |

- Side margins 72 px left and 128 px right; the wider right margin is for the platforms' buttons.
- Title to first content 36 px or more. Side-by-side columns 24–32 px (`columns()`). Step rows 12–16 px. Between major groups about 40 px or more.
- Keep at least 68 px between the lowest picture and the tallest caption that can show with it: `stageBottom(3)` = 1324, and `stageBottom(4)` = 1248 where a caption wraps to four lines.
- Spread groups over the stage height instead of packing them in the middle. Never shrink caption type to make room.
- Captions: 46 px, semibold (600) with heavier emerald terms, Khmer line height 1.65.
- The presenter stands on the stage floor, only where a lower corner is free, as a guide, not a fixture.
- Check settled frames **and** mid-transition frames, one for every caption page, and the longest captions.
- To see the regions in Studio, turn on `showSafeArea` in the props panel.

Platform overlays differ by app and change over time, so check a finished video on a real phone.
