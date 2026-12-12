# AGENTS.md — Tech Video Studio

Canonical instructions for every AI coding agent (Claude Code, Codex, Gemini CLI / Antigravity).
`CLAUDE.md` and `GEMINI.md` only point here. **Read `PROGRESS.md` first**: it holds the current status, open tasks and the next action. Update it after every meaningful milestone, not only at the end of a session.

Legend: **[APPROVED]** = the owner asked for it explicitly. **[PROVISIONAL]** = a design decision made by an agent that still needs the owner's review.

## 1. Purpose and scope [APPROVED]

A reusable Remotion system for professional **9:16 (1080×1920, 30 fps)** technology explainer videos in **Khmer with English technical terms** (also English), for TikTok, Facebook Reels and YouTube Shorts. Narration comes from the owner's separate local voice-cloning project; this repo only imports finished audio and subtitles.

Out of scope (never add): database, authentication, backend server, cloud storage, paid APIs, another TTS engine (including Edge TTS), AI voice generation, a custom video editor, automatic commit / push / deploy. Never modify the voice-cloning project.

**Every explainer video follows `docs/EDUCATIONAL_CONTENT_STANDARD.md` ("Simple to understand, complete in meaning.") and `docs/VISUAL_STORYTELLING.md`** [APPROVED]: one continuous story, no progress bars, chapter or scene counters, or slide navigation; narration sections are sync data only; the narration is one untouched continuous track.

## 2. Architecture

```
src/types/          VideoConfig, SceneDefinition, CaptionCue, Theme
src/config/         theme.ts (Mint & Emerald + light), formats.ts (safe areas), fonts.ts, ThemeContext
src/lib/            animation, text (Khmer), frames (ms↔frame, the only converter), timing, captions, captionFit, audio, resolve, metadata, layout, pacing
src/lib/narration/  narration contract: types, validate, normalize, package (importer), timeline (+ bindings), duration, audioProbe
src/components/     animation/ diagrams/ typography/ layouts/ captions/ audio/ presenter/ web/
src/compositions/   <id>/ config.ts · scenes.tsx · <Component>.tsx   (one folder per video)
public/fonts        Inter, Kantumruy Pro (Latin+Khmer), JetBrains Mono (OFL)
public/videos/<id>  narration, subtitles, scene manifest (git-ignored audio)
public/private/<id> imported personal / cloned-voice narration (whole folder git-ignored)
narration/          the owner's exported narration ZIPs (git-ignored)
public/presenters   optional personal presenter images
scripts/            verify-assets, probe-video, new-video, render-doctor, selftest, narrationtest, v3test, narration-import, narration-fixture (+ lib/: zip, packageIO, fixture, subtitles)
schemas/            narration.schema.json
examples/narration/ example-narration.json, example-captions.srt/.vtt
docs/               EDUCATIONAL_CONTENT_STANDARD.md, VISUAL_STORYTELLING.md, CSR_VS_SSR.md, NARRATION.md, NARRATION_FORMAT.md, VOICE_STUDIO_INTEGRATION.md, COMPONENTS.md, PRESENTER.md, AGENTS_SETUP.md
```

A video = a typed `VideoConfig` + a scene registry (`type` string → React component) bound to the generic `TechVideo` engine. Duration, size and fps come from `calculateTechVideoMetadata` (reads the audio when present). Compositions are registered in `src/Root.tsx`. Existing compositions: `TechStudioDemo` (V1, kept for comparison, uses the `light` theme and the dark caption pill), `TechStudioDemoV2` (Mint & Emerald, "How an API Works", 44 s, silent), `NarrationFixture` (SYNTHETIC test video for the narration pipeline: test tones, labelled on screen), `TechStudioDemoV3` (narrated "How an API Works"; real recording, length and captions from the imported package), `CSRvsSSR` (production video 001, `docs/CSR_VS_SSR.md`), `RenderSmoke` (diagnostics).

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

Vertical plan (`STAGE` in `src/lib/layout.ts`): safe top 220 · headline 232–372 · stage 380–1010 · presenter band 1010–1285 · caption band 1285–1450 · platform UI below 1480. Right margin 128 px (reaction buttons), left 72 px. Content must stay inside `safeRect()`. This is the plan of the demo videos; narrated explainers such as `CSRvsSSR` use `src/config/spacing.ts` and `docs/VISUAL_STORYTELLING.md`.

- No clipped or overlapping text, icons, cards, arrows or presenter. No `overflow:hidden` to hide problems; size containers from their content (`browserHeightFor`, `dataTableHeight`, `jsonCardHeight`).
- Describe scene geometry as data (`compositions/<id>/geometry.ts`) and cover it with overlap/safe-area tests in `scripts/selftest.ts`.
- Check entrances, exits and mid-transition frames, not just the settled state. Use `showSafeArea` (Studio props) to see the guides; they never render into the MP4.

## 8. Animation and pacing [APPROVED guidelines, flexible]

Text in 0.4–0.7 s, components in 0.5–0.8 s, data movement 0.8–1.5 s, scene transitions 0.5–0.8 s, concept scenes 5–10 s, complex ones 10–15 s (`src/lib/pacing.ts`). Smooth easing, no bouncing/spinning, introduce elements progressively, animate cause → effect in the correct technical order. **Narration controls timing**; never stretch narration to fit an animation.

## 9. Technical illustration standards [APPROVED]

Clean 2D vector + simplified real software UI (browser, terminal, editor, JSON, HTTP). Thin connection lines, dashed animated lines, travelling packets, meaningful status changes (idle → loading → success/error). Requests = steel blue, processing/responses = emerald, highlights = amber. Avoid turning everything into rounded dashboard cards. A server must visibly receive, process, query and respond.

## 10. Presenter system [APPROVED]

`<Presenter>` shows a reaction character beside the diagram: twelve pose names (neutral, thinking, pointLeft, pointRight, pointUp, pointUpRight, pointUpLeft, explaining, surprised, confused, happy, confident), bottom-left/right, enter/exit, subtle idle, pose timeline, optional pointing. Optional per scene and per video. It lives in its own band and must not cover diagrams, labels or captions. No lip sync, no facial animation, no external AI image APIs.

- **The owner's personal reaction pack is the approved default presenter** (`defaultPresenterKind = "personal"` in `src/config/presenters.ts`). Six poses: neutral, thinking, **pointUpRight**, surprised, explaining, confident, in `public/presenters/personal/<pose>.png` (520×469 transparent PNG, heads aligned). The diagonal up-right point (`pointUpRight`) is the default pointing reaction; `poseToward` and `pointAt` choose it for targets on the right.
- The built-in SVG "anime" character is an original **placeholder**, kept as an optional alternative (`presenter="anime"`), and as the automatic fallback when the personal files are missing. Switch per video with the `presenter` prop (`"personal" | "anime" | "none"`).
- Pose context: neutral = introduction; thinking = questions/problems; point = direct attention to a diagram element; explaining = technical explanation; surprised = discovery or misconception; confident = conclusion/takeaway. Missing poses fall back (`POSE_FALLBACKS`): pointUp/pointRight→pointUpRight, pointUpLeft/pointLeft→explaining, happy→confident, confused→thinking.
- **Optional mirroring:** `pointUpLeft` is the horizontal mirror of `pointUpRight`. It is drawn only when a `<Presenter allowMirror>` asks for it and the pack lists it in `mirrors` (`PERSONAL_MIRRORS`); otherwise it falls back to `explaining`. The flip is a CSS `scaleX(-1)` on screen; the PNG is never modified. Use it for short pointing gestures only (the face is flipped too).
- `<Presenter>` props: `kind`, `side`, `scale`, `anchor`, `offset`, `visible`, `opacity`, `allowMirror`, `enterAt`, `exitAt`, `idle`, `timeline`. Pose changes cross-fade over 12 frames, with a restrained rise/sink on entrance/exit and 1.5 px breathing (no bounce).
- **Never retouch, beautify or regenerate the owner's photos.** Pixels are cut out, uniformly scaled and positioned only. The only allowed transform on screen is the opt-in mirror above.
- **Privacy:** `public/presenters/personal/` and `public/presenters/source/` are git-ignored. Never commit, publish or upload them, and never send them to external services, unless the owner explicitly approves publishing. Local cut-out (works for Claude, Codex and Gemini alike): `npm run presenter:cutout` (= `python3 scripts/presenter-cutout.py --preview`); workflow in `docs/PRESENTER.md`.
- Adding or replacing poses, local setup and image requirements: `docs/PRESENTER.md`. Never copy a copyrighted character or another creator's identity.

## 11. Narration and subtitles [APPROVED]

Support WAV/MP3 (full video or per scene), SRT/VTT/JSON, measured duration, scene manifests, optional music and SFX. Without narration the video stays silent with an "awaiting audio" state (Studio only). **Never fabricate speech or word-level timestamps**: cues are `actual` only when they come from a file; inline/paginated cues are `estimated`. Word highlight needs real timestamps for every word. Captions: plain bold dark-emerald text, emerald keywords, no heavy box by default (variants: marker / pill / dark), max two lines, in the caption band. Details: `docs/NARRATION.md`.

### Narration contract and narration-driven videos (Phase 5)

The voice project (separate, never modified here) exports a **package**; this repo imports it locally. Specs: `docs/NARRATION_FORMAT.md` (canonical), `schemas/narration.schema.json`, `docs/VOICE_STUDIO_INTEGRATION.md` (handoff for the exporter side).

- **Package:** `narration.wav|mp3` + `timing.json` (+ `captions.srt/.vtt`, `script.txt`, `segments/*.wav`). Folder or ZIP. `timing.json` is canonical (schema 1.x, **integer ms**, segments with unique ids, optional `sceneId`, `words`, `pauses`, `captionText`). SRT/VTT alone, legacy `scenes.json` and legacy caption JSON are converted; nothing is invented (no word timing, no scene ids).
- **Import:** `npm run narration:import -- <folder|zip> [--id] [--force] [--dry-run]` validates first, writes nothing on error, then copies to `public/videos/<projectId>/`. Config: `narration: { package: "videos/<id>", introSec?, tailSec?, outroSec?, events? }`. A missing package = "awaiting audio"; an invalid one throws with every issue (never silently wrong).
- **Time:** all ms↔frame maths lives in `src/lib/frames.ts` (boundaries from absolute ms, round half up; durations round up; no drift). Do not write another converter.
- **Duration:** `calculateMetadata` → `resolveVideo` → `computeNarrationDuration`: intro + audio (or last segment/pause) + tail, or the latest narration-bound animation, + outro. No minimum or maximum. Narration is never sped up or cut; a smaller forced `durationInFrames` is ignored with a warning.
- **Sync:** scenes start at the first segment of their `sceneId`; captions come from segments (phrase level, word highlight only with real words); scene components use `useNarrationEvent / useNarrationSegment / useGlobalFrame` (`src/components/narration/`); presenter reactions use `buildPresenterPlan` (`src/components/presenter/narrationPlan.ts`), which skips and reports repeats and rapid changes. Choreography stays in the video.
- **Private narration:** import with `--out public/private`; never put a personal or cloned voice in `public/videos` fixtures, tests or Git, and never upload it. Audio checksum (`metadata.sha256`) is verified; macOS metadata entries are ignored after the safety checks.
- **Packages without `sceneId`:** set `startsAtSegment` on each storyboard scene (ids only, never times).
- **Demo V3 pattern (reuse for new narrated videos):** `compositions/demoV3/` = `config.ts` (storyboard) · `geometry.ts` (positions as data) · `choreography.ts` (frames from beats, `src/lib/beats.ts`) · `stage.tsx` (one persistent diagram that transforms between scenes) · composition. Within-phrase cues are approximate fractions; only segment boundaries are measured.
- **Safety:** ZIPs are read by `scripts/lib/zip.ts` (`zlib` only, no dependency): traversal, absolute/backslash paths, symlinks, encryption, ZIP64, size and entry limits, CRC and name mismatches are rejected before anything is written.
- **Fixture:** `npm run narration:fixture` creates the deterministic SYNTHETIC package in `public/videos/fixture-narration` (git-ignored); composition `NarrationFixture`. Never use it as production narration.

## 12. Rendering and verification [APPROVED]

Demo V3: `npm run render:demo:v3` → `out/tech-studio-demo-v3.mp4` (H.264 + AAC), then `npm run probe:demo:v3`. Demo V2: `npm run render:demo:v2` → `out/tech-studio-demo-v2.mp4` (H.264, CRF 16). Then `npm run probe:demo:v2` (ffprobe: 1080×1920, 30 fps, 44 s). **Never claim a render succeeded unless the MP4 exists and ffprobe verified it.** If rendering fails, run `npm run render:doctor` and record the result in `PROGRESS.md`. Never disable browser security to get around errors. Inspect frames from every scene and transitions.

## 13. Testing [APPROVED]

Run and report honestly: `npm run lint` (eslint + tsc), `npm run test:logic` (layout, presenter, timing), `npm run test:narration` (contract, importer, ZIP safety, frames, sync, durations), `npm run verify:assets`; `npm run test:v3` (narrated demo, made-up data only); `npm run test:csr` (production video 001); `npm run test` runs all four suites and `npm run check` runs everything. Tests use real files, real ZIP bytes and real audio (MP3 needs `ffmpeg`; it is reported SKIPPED, not passed, when missing). Do not report a check as passed unless it actually ran. In a Linux sandbox where the Mac `esbuild` binary cannot run, compile the self-test with `tsc` (see `PROGRESS.md`) and say so.

## 14. Assets [APPROVED]

Fonts in `public/fonts` (OFL licences kept). Per-video files in `public/videos/<id>/`; personal narration in `public/private/<id>/` and the ZIPs in `narration/` (both git-ignored). Narration recordings, music, SFX, `out/`, the personal presenter pack (`public/presenters/personal/`) and the original reaction sheet (`public/presenters/source/`) are git-ignored. Never commit personal recordings or photos.

## 15. Creating a future video

`npm run new-video -- <id> "Title"`, edit `config.ts`, build scenes from the component library, register in `Root.tsx`, extend geometry tests, add captions (Khmer wording reviewed by a native speaker), then verify as above. Reuse components; add new ones to the library, not to a single video.

## 16. Restrictions and known limitations

- Never auto-commit, push or deploy. Never modify unrelated projects.
- Sample Khmer captions in Demo V2 are examples and need native-speaker review.
- The Studio may show "Can't save default props"; edit `config.ts` directly.
- Narration limits: word timing is only as good as the exporter's alignment (Khmer needs a Khmer-aware aligner); a scene transition takes 0.6 s from the first segment of the scene; one ZIP package per import; ZIP64/encrypted archives refused.
- Rendering on the owner's Mac uses the installed Google Chrome (set in `remotion.config.ts`), because Remotion's own headless shell crashes there with "Target closed" (`PROGRESS.md`). Keep that setting. Do not copy or relink the browser, or otherwise change where it lives, without the owner's explicit approval.
- Only use the owner's own materials: no copying other creators' branding.
- The personal presenter pack is local-only: a fresh clone falls back to the anime placeholder until the pack is set up (docs/PRESENTER.md).
