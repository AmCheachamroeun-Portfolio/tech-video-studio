# AGENTS.md — Tech Video Studio

Canonical instructions for every AI coding agent (Claude Code, Codex, Gemini CLI / Antigravity).
`CLAUDE.md` and `GEMINI.md` only point here. **Read `PROGRESS.md` first**: it holds the current status, open tasks and the next action. Update it after every meaningful milestone, not only at the end of a session.

Legend: **[APPROVED]** = the owner asked for it explicitly. **[PROVISIONAL]** = a design decision made by an agent that still needs the owner's review.

## 1. Purpose and scope [APPROVED]

A reusable Remotion system for professional **9:16 (1080×1920, 30 fps)** technology explainer videos in **Khmer with English technical terms** (also English), for TikTok, Facebook Reels and YouTube Shorts. Narration comes from the owner's separate local voice-cloning project; this repo only imports finished audio and subtitles.

Out of scope (never add): database, authentication, backend server, cloud storage, paid APIs, another TTS engine (including Edge TTS), AI voice generation, a custom video editor, automatic commit / push / deploy. Never modify the voice-cloning project. The CSR vs SSR production video has not been started; do not start it until asked.

## 2. Architecture

```
src/types/          VideoConfig, SceneDefinition, CaptionCue, Theme
src/config/         theme.ts (Mint & Emerald + light), formats.ts (safe areas), fonts.ts, ThemeContext
src/lib/            animation, text (Khmer), timing, captions, captionFit, audio, resolve, metadata, layout, pacing
src/components/     animation/ diagrams/ typography/ layouts/ captions/ audio/ presenter/
src/compositions/   <id>/ config.ts · scenes.tsx · <Component>.tsx   (one folder per video)
public/fonts        Inter, Kantumruy Pro (Latin+Khmer), JetBrains Mono (OFL)
public/videos/<id>  narration, subtitles, scene manifest (git-ignored audio)
public/presenters   optional personal presenter images
scripts/            verify-assets, probe-video, new-video, render-doctor, selftest
docs/               NARRATION.md, COMPONENTS.md, PRESENTER.md, AGENTS_SETUP.md
```

A video = a typed `VideoConfig` + a scene registry (`type` string → React component) bound to the generic `TechVideo` engine. Duration, size and fps come from `calculateTechVideoMetadata` (reads the audio when present). Compositions are registered in `src/Root.tsx`. Existing compositions: `TechStudioDemo` (V1, kept for comparison, uses the `light` theme and the dark caption pill), `TechStudioDemoV2` (Mint & Emerald, "How an API Works", 44 s, silent), `RenderSmoke` (diagnostics).

## 3. Coding conventions [APPROVED]

- TypeScript strict, `noUnusedLocals`; run `npm run lint` before finishing. No new dependencies without a real need.
- Plain React components. Colours, fonts and shadows come from `useTheme()`; **never hardcode colours in compositions**. New themes go in `src/config/theme.ts` and the `themes` registry.
- Keep paths portable: no machine-specific absolute paths in shared config. The project path contains spaces, so quote paths in shell commands and use argument arrays in scripts.
- Prefer editing existing components over adding parallel ones. Do not remove working features.

## 4. Remotion rules [APPROVED]

- All motion is a pure function of `useCurrentFrame()` (use `interpolate`, `spring` with damping 200, `Easing`). No CSS transitions/animations, no `Math.random`, no `Date`, no timers. Sine waves of the frame are fine (idle motion).
- Rendering any frame in any order must give the same pixels.
- Use `<Sequence>`/`TransitionSeries` for timing, `staticFile()` for `public/` assets, `calculateMetadata` for audio-driven duration.
- Read the Remotion skills in `.agents/skills/` (see `docs/AGENTS_SETUP.md`) before non-trivial Remotion work. Do not reinstall or overwrite them.

## 5. Visual identity: Mint & Emerald [APPROVED tokens, PROVISIONAL fine-tuning]

Tokens: background `#F1FAF6`, near-white `#FCFDFB`, grid `#C5E4D7`, glow `#C5EFDC`, primary emerald `#07876D`, dark text `#17372E`, secondary text `#59776B`, surface `#FFFFFF`, success `#059669`, amber highlight `#D97706`.
[PROVISIONAL] Added helpers: `emeraldInk #05705B` and `amberInk #B45309` (darker text variants for 4.5:1 contrast), `blue #2F7A9E` (muted steel for outgoing requests only), `teal #0E9B83`, `error #CF4B3F`.

Background: fine square grid, soft mint ambient light, calm near-white centre, optional perspective floor, very slow deterministic drift. No particles, neon or heavy glow. It should feel like a premium motion-graphics studio, not a dashboard or slide template.

## 6. Typography [APPROVED]

Inter (English), Kantumruy Pro (Khmer), JetBrains Mono (code, URLs, JSON). Use `<Txt>`: it detects Khmer, sets `lang="km"`, line-height ≥ 1.6, never letter-spacing, never `overflow:hidden`. Do not make everything bold; titles 800, labels 600–700, body 500. Keep English technical terms correctly spelled inside Khmer sentences. Mobile minimums: supporting text ≥ 38 px, captions 48 px.

## 7. Layout and safe zones [APPROVED]

Vertical plan (`STAGE` in `src/lib/layout.ts`): safe top 220 · headline 232–372 · stage 380–1010 · presenter band 1010–1285 · caption band 1285–1450 · platform UI below 1480. Right margin 128 px (reaction buttons), left 72 px. Content must stay inside `safeRect()`.

- No clipped or overlapping text, icons, cards, arrows or presenter. No `overflow:hidden` to hide problems; size containers from their content (`browserHeightFor`, `dataTableHeight`, `jsonCardHeight`).
- Describe scene geometry as data (`compositions/<id>/geometry.ts`) and cover it with overlap/safe-area tests in `scripts/selftest.ts`.
- Check entrances, exits and mid-transition frames, not just the settled state. Use `showSafeArea` (Studio props) to see the guides; they never render into the MP4.

## 8. Animation and pacing [APPROVED guidelines, flexible]

Text in 0.4–0.7 s, components in 0.5–0.8 s, data movement 0.8–1.5 s, scene transitions 0.5–0.8 s, concept scenes 5–10 s, complex ones 10–15 s (`src/lib/pacing.ts`). Smooth easing, no bouncing/spinning, introduce elements progressively, animate cause → effect in the correct technical order. **Narration controls timing**; never stretch narration to fit an animation.

## 9. Technical illustration standards [APPROVED]

Clean 2D vector + simplified real software UI (browser, terminal, editor, JSON, HTTP). Thin connection lines, dashed animated lines, travelling packets, meaningful status changes (idle → loading → success/error). Requests = steel blue, processing/responses = emerald, highlights = amber. Avoid turning everything into rounded dashboard cards. A server must visibly receive, process, query and respond.

## 10. Presenter system [APPROVED requirements, PROVISIONAL art]

`<Presenter>` shows a reaction character beside the diagram: ten poses (neutral, thinking, pointLeft, pointRight, pointUp, explaining, surprised, confused, happy, confident), bottom-left/right, enter/exit, idle motion, pose timeline, optional pointing. Optional per scene and per video. It lives in its own band and must not cover content or captions. No lip sync. Art is replaceable by the owner's transparent photos without code changes (`docs/PRESENTER.md`). **The built-in SVG character is a placeholder, not final art.** Never copy a copyrighted character or another creator's identity.

## 11. Narration and subtitles [APPROVED]

Support WAV/MP3 (full video or per scene), SRT/VTT/JSON, measured duration, scene manifests, optional music and SFX. Without narration the video stays silent with an "awaiting audio" state (Studio only). **Never fabricate speech or word-level timestamps**: cues are `actual` only when they come from a file; inline/paginated cues are `estimated`. Word highlight needs real timestamps for every word. Captions: plain bold dark-emerald text, emerald keywords, no heavy box by default (variants: marker / pill / dark), max two lines, in the caption band. Details: `docs/NARRATION.md`.

## 12. Rendering and verification [APPROVED]

`npm run render:demo:v2` → `out/tech-studio-demo-v2.mp4` (H.264, CRF 16). Then `npm run probe:demo:v2` (ffprobe: 1080×1920, 30 fps, 44 s). **Never claim a render succeeded unless the MP4 exists and ffprobe verified it.** If rendering fails, run `npm run render:doctor` and record the result in `PROGRESS.md`. Never disable browser security to get around errors. Inspect frames from every scene and transitions.

## 13. Testing [APPROVED]

Run and report honestly: `npm run lint` (eslint + tsc), `npm run test:logic`, `npm run verify:assets`. Do not report a check as passed unless it actually ran. In a Linux sandbox where the Mac `esbuild` binary cannot run, compile the self-test with `tsc` (see `PROGRESS.md`) and say so.

## 14. Assets [APPROVED]

Fonts in `public/fonts` (OFL licences kept). Per-video files in `public/videos/<id>/`. Narration recordings, music, SFX, `out/` and any personal presenter photos (`public/presenters/personal/`) are git-ignored. Never commit personal recordings.

## 15. Creating a future video

`npm run new-video -- <id> "Title"`, edit `config.ts`, build scenes from the component library, register in `Root.tsx`, extend geometry tests, add captions (Khmer wording reviewed by a native speaker), then verify as above. Reuse components; add new ones to the library, not to a single video.

## 16. Restrictions and known limitations

- Never auto-commit, push or deploy. Never modify unrelated projects.
- Sample Khmer captions in Demo V2 are examples and need native-speaker review.
- The Studio may show "Can't save default props"; edit `config.ts` directly.
- Render blocker: headless Chrome crashed with "Target closed" on the owner's Mac (see `PROGRESS.md`).
- Only use the owner's own materials: no copying other creators' branding.
