# PROGRESS — Tech Video Studio (handover for any AI agent)

_Last updated: 2026-12-10 (Phase 8 Demo V3 built and checked in Studio; MP4 render still blocked). Update after every milestone._

Read `AGENTS.md` first (rules), then this file (state).

## Latest milestone: Phase 8 — Demo V3, narration-driven (2026-12-10)
Plan: protect private files → import the real package → build `TechStudioDemoV3` on the V2 look → verify in Studio → render and probe → tests and docs. Everything is done **except the render step**.

**Done**
- Privacy: `/narration/` (already present) and `/public/private/` ignored; `git check-ignore` confirmed the ZIP, the five imported files, `out/` and the presenter folders. Nothing private is tracked or in history. Nothing committed.
- Imported `narration/tech-studio-demo-v3-2.zip` into `public/private/tech-studio-demo-v3/`: 11 entries, 6 macOS metadata ignored, 5 segments (p001–p005), 4 pauses, audio 22096 ms (declared = measured; 48 kHz mono 24-bit PCM), SHA-256 verified, no warnings. SRT, VTT and script agree with `timing.json`; text is NFC. Peak -12.5 dBFS, about -31.9 LUFS (quiet; left unchanged).
- Segments (ms): p001 0–3580 · p002 4180–7878 · p003 8478–13095 · p004 13695–17016 · p005 17616–22096. Scene start frames 0, 125, 254, 411, 528; total 699 frames (23.3 s, 1.2 s end hold).
- Importer fixes: `__MACOSX` blocked shared-folder detection; `metadata.sha256` was never checked; ZIPs with a top folder could not be written. Resolver fix: a missing narration package now reports "awaiting audio", not "silent".
- New: `compositions/demoV3/`, `lib/beats.ts`, `lib/narration/sceneMapping.ts`, `components/diagrams/api.tsx`, `components/layouts/SceneHeadline.tsx`, `scripts/v3test.ts`; scripts `render:demo:v3`, `probe:demo:v3`, `test:v3`; the probe now checks audio and video length.

**Verified (actually run)**
- `tsc --noEmit` clean; `eslint src` clean; 26 logic + 94 narration + 15 V3 tests passed; `verify:assets` OK. Run in the agent's Linux VM on a copy of the sources with Linux `node_modules` (`npm ci --ignore-scripts`), not through the Mac's own esbuild.
- Studio: V3 registers (699 frames, five scenes), scrubbing works, frames inspected in all five scenes at 1080×1920 coordinates and phone size (about 355 px wide): no clipping, all three records visible, text inside the safe area, six-pose pack loads. Audio is served and decodes to 22.096 s; muted playback of about 6 s ran without console errors (preview about 10 FPS in the agent's browser pane). V1 and V2 still open.

**Not verified**
- No MP4, so no ffprobe of a video, no extracted review frames, no audio/video sync check on a file.
- Nobody has listened to the video in sync; Khmer rendering and wording need the owner's eye and ear.

**Render blocker findings (this session)**
- `RenderSmoke` fails with default settings and with `swangle`: "Target closed". `out/` does not exist.
- macOS crash reports: the `chrome-headless-shell` child processes abort in `base::i18n::InitializeICU()`, then the main process aborts for "unusable GPU process". `icudtl.dat` is present (10,824,576 bytes).
- Likely, **not confirmed**: macOS privacy protection for `~/Documents` (this project is there) blocks the helper processes from reading the browser folder. Reported for the same symptom in github.com/opus-pro/reelmakeeasy/pull/18.
- Untried options: (a) on the Mac, with Google Chrome installed: `npm run render:demo:v3 -- --browser-executable="/Applications/Google Chrome.app/Contents/MacOS/Google Chrome" --chrome-mode=chrome-for-testing`; (b) run `npm run render:demo:v3` from the macOS Terminal app rather than an editor terminal; (c) keep a copy of Remotion's browser outside `Documents` and link to it, or move the project out of `Documents` (needs the owner's approval for an agent to do it).

## Previous milestone: Phase 5 — shared narration contract and narration-driven architecture (2026-12-10)
Specs: `docs/NARRATION_FORMAT.md` (canonical), `schemas/narration.schema.json`, `docs/VOICE_STUDIO_INTEGRATION.md` (self-contained handoff for the voice project), `examples/narration/`. Rules for agents: AGENTS.md §11.

**Built (all new code reuses the existing resolve/metadata pipeline; nothing duplicated):**
- `src/lib/frames.ts`: the single ms↔frame module (`timing.ts` re-exports it). `src/lib/narration/*`: types, validator (stable error codes), normaliser (contract / legacy manifest / legacy caption JSON / SRT / VTT), pure package importer, timeline + event bindings, duration, WAV probe.
- `scripts/lib/zip.ts` (defensive ZIP reader/writer on `node:zlib`, no new dependency), `packageIO.ts`, `fixture.ts`, `subtitles.ts`; CLIs `narration-import.ts`, `narration-fixture.ts`; npm scripts `narration:import`, `narration:fixture`, `test:narration`, `test`.
- Wiring: `narration.package/introSec/outroSec/events` and `captions.bottom/maxWidth` in `VideoConfig`; `resolveVideo` loads and validates `timing.json`, measures audio, never truncates; `ResolvedVideo.narration`; audio starts after the intro offset; `NarrationProvider`, `SceneFrameProvider`, `useNarrationEvent/Segment`, `useGlobalFrame`; `buildPresenterPlan`; caption word highlight now keeps the spacing of the caption text (`wordGaps`).
- `NarrationFixture` composition (SYNTHETIC, labelled on screen, test tones, not Demo V3, not CSR vs SSR). Generated package is git-ignored: run `npm run narration:fixture`.

**Verified (actually run):** `tsc --noEmit` clean; `eslint src` clean; 26 logic tests + 94 narration tests passed (compiled with a Linux esbuild installed in /tmp, because the project's Mac esbuild cannot run in the VM; `npm run test:narration` itself was not run on the Mac); `verify:assets` OK; fixture import CLI (folder, `--dry-run`, failure exit code 1); real MP3 decoded via ffmpeg-generated file; fixture WAV ffprobe: pcm_s16le, 16 kHz, mono, 22.5 s; Studio (localhost:3000): `NarrationFixture` registers at 699 frames, scene starts, captions, word highlight, pause, presenter reactions and packets checked at six time points; Demo V2 still 1320 frames with the same scene starts (test) and re-checked in Studio.
**Not verified:** any MP4 (render still fails with "Target closed", also for `NarrationFixture`; `out/` does not exist, so there is no ffprobe of a video and no rendered-frame review); `npm run test:narration`, `npm run narration:import` and `npm run narration:fixture` through the Mac's own esbuild; `remotion compositions` CLI (cannot run in the VM; the Studio's composition list was used instead); real voice-project export (none exists yet).
**Open design notes:** a scene's transition starts at its first segment, so it is fully visible about 0.6 s later; Khmer word timing needs a Khmer-aware aligner on the export side.

## Previous milestone: final personal presenter sheet integrated (2026-12-10)
- The owner replaced the source sheet with the **final approved** one: `public/presenters/source/presenter-reactions.png` (SHA-256 `b93b2306…ce2785`, left untouched). Top row: neutral, thinking, pointing diagonally up-right. Bottom row: surprised, explaining, confident.
- Processed pack (local, no uploads, no retouching): `public/presenters/personal/{neutral,thinking,pointUpRight,surprised,explaining,confident}.png`, 520×469 RGBA, heads aligned, one shared bottom. Produced by `npm run presenter:cutout` (`scripts/presenter-cutout.py`: Lab backdrop fit + GrabCut + colour un-mixing for hair and fingers; backdrop seeds are full-height side strips). Both the source and personal folders are git-ignored.
- **`pointUpRight` is the default pointing pose.** `pointUpLeft` is its optional on-screen mirror (`allowMirror` + `PERSONAL_MIRRORS`); the PNG is never changed. `<Presenter>` also gained `opacity`; pose cross-fade is 12 frames.
- Demo V2: left presenter (first half) points up-right at the browser and database; right presenter (second half, from the data scene) points up-left, mirrored, at the server and then the browser. Technical content, pacing and captions are unchanged.
- Verified: `tsc` and `eslint src` clean; 26 logic tests pass (run through the tsc+node trick, not esbuild); `verify:assets` OK (six poses, one size 520x469, alpha, config size matches, git-ignore entries). Frames checked in Studio: up-right point, surprised, mirrored up-left points, takeaway, captions separate, nothing overlapping.
- **Not verified: the MP4.** The Studio render job failed again with "Protocol error (Runtime.callFunctionOn): Target closed". `out/` does not exist, so there is no ffprobe result and no rendered-frame review.
- Open: render on the Mac (`npm run render:doctor`, `npm run render:demo:v2`, `npm run probe:demo:v2`), review presenter size/pacing in the real MP4, native-speaker Khmer review.

## Earlier milestone
Foundation Refinement V2 and Multi-Agent Compatibility. All code and docs are written.

## Status
| Area | Status |
| --- | --- |
| V1 foundation (components, captions, audio, scripts, V1 demo) | DONE |
| Mint & Emerald theme + grid background (default, `lightTheme` kept) | DONE, seen in Studio |
| Layout safeguards, Grace clipping fix (`BrowserWindow`, `layout.ts`, geometry tests) | DONE, seen in Studio |
| Caption redesign (plain/marker/pill/dark, 2-line fit check) | DONE |
| Presenter system (10 pose names, image assets, SVG placeholder) | DONE |
| Personal reaction pack cut-out (6 poses) and integration as default | DONE, checked in Studio only |
| `TechStudioDemoV2` (6 scenes, 44 s = 1320 frames, silent) | DONE, previewed in Studio only |
| Regression tests (26 logic + 94 narration + 15 V3 tests) | DONE, all passed (run in the Linux VM; see milestone for how) |
| Narration contract, importer, ZIP safety, dynamic duration, sync hooks, fixture | DONE, verified by tests and Studio; no MP4 |
| AGENTS.md / CLAUDE.md / GEMINI.md / `.gemini/settings.json` / docs/AGENTS_SETUP.md | DONE (mechanisms checked in docs, not by launching each agent) |
| README, docs/COMPONENTS.md, docs/PRESENTER.md | DONE |
| `render:doctor` diagnostic script | DONE, not yet run on the Mac |
| `TechStudioDemoV3` (real narration, 699 frames) | DONE, checked in Studio; no MP4 |
| **MP4 render of Demo V3 and ffprobe verification** | **NOT DONE — same blocker** |
| **MP4 render of Demo V2 and ffprobe verification** | **NOT DONE — headless Chrome "Target closed" on the user's Mac** |
| Frame-by-frame check of transitions and rendered Khmer | NOT DONE (needs a render) |
| Native-speaker review of the Khmer sample captions | NOT DONE |

## Render blocker (unresolved)
Newer findings are in the Phase 8 milestone above.
"ProtocolError: Runtime.callFunctionOn: Target closed" happens even for the trivial `RenderSmoke` composition. The cached headless shell is a valid arm64 Mach-O. `--concurrency=1` and `--gl=angle` did not help. The agent VM cannot run the Mac's Chrome, so the cause is unknown.
On the Mac run: `npm run render:doctor` (then `-- --reinstall-browser` if suggested), then `npm run render:demo:v2`, then `npm run probe:demo:v2`. Do not disable security protections to bypass it. Record the doctor output here.

## Verification log (what actually ran)
- `tsc --noEmit`: clean. `eslint src`: clean. `verify:assets`: OK (presenter image-set check included).
- Self-tests: 25/25 passed (4 new presenter tests: default pack, fallbacks, plan, clearance), compiled with tsc and run with node in the Linux VM (the Mac esbuild binary cannot run there). `npm run test:logic` itself was not run in the VM.
- Studio preview (built-in browser): all six V2 scenes inspected; three layout issues found and fixed (chip spacing, rows→JSON chip, duplicated Khmer line, orphaned "out.").
- No MP4 exists; no ffprobe result exists.

## Findings
- Skills: `skills-lock.json` lists 14; `.agents/skills/` has the same 14 (SKILL.md in each); `.claude/skills` → `../.agents/skills`. `computedHash` not reproducible here, so hash-level mismatch is unverified. Nothing reinstalled.
- Git: single commit `73ea268`; all V1 and V2 work is uncommitted (rule: never auto-commit).
- `node_modules` has four pure-JS Remotion packages copied by hand (`@remotion/fonts`, `transitions`, `motion-blur`, `shapes`). Run `npm install` on the Mac.
- White on emerald `#07876D` is 4.47:1: only large bold labels may use it; small text uses `emeraldInk`.

## Approved vs provisional
Approved: palette tokens, Inter/Kantumruy Pro/mono, pacing ranges, caption rules, presenter requirements, silent demo, no new services. Approved since 2026-12-10: the personal reaction pack as the default presenter. Provisional (needs review): helper colours (`emeraldInk`, `amberInk`, steel blue), band positions in `STAGE`, the anime placeholder, V2 scene timing and Khmer wording, caption size 48 px, presenter scale 0.92 and the pose plan.

## Environment notes
- Agent VM is Linux aarch64; Mac binaries (esbuild, Chrome) cannot run. Project path has spaces: always quote it.
- Linux esbuild for tests: `mkdir -p /tmp/esb && cd /tmp/esb && npm init -y && npm i esbuild`, then bundle with `/tmp/esb/node_modules/.bin/esbuild scripts/narrationtest.ts --bundle --platform=node --format=esm --banner:js="import{createRequire}from'module';const require=createRequire(import.meta.url);" --outfile=/tmp/nb/narrationtest.mjs` and run with node (same for `selftest.ts`).
- Test trick (alternative): `npx tsc scripts/selftest.ts --outDir /tmp/st --module commonjs --moduleResolution node --target es2022 --skipLibCheck --esModuleInterop --jsx react-jsx --noEmit false --rootDir . --types node,react && ln -sfn "$PWD/node_modules" /tmp/st/node_modules && node /tmp/st/scripts/selftest.js`

## Hard constraints
No database/auth/backend/cloud/paid APIs/other TTS/Edge TTS; do not touch the voice-cloning project; no auto commit/push/deploy; no CSR vs SSR video yet; never claim a render without the verified MP4.

## Next actions
1. Get one render working on the Mac (options in the Phase 8 render findings), starting with `npm run render:demo:v3`.
2. `npm run probe:demo:v3`, then extract review frames into `out/review/` (hook, request, processing, database rows, response, browser data, conclusion) and inspect them.
3. Owner: watch with sound; check Khmer captions, pacing, presenter; decide whether to raise the narration volume.
4. Only then plan the CSR vs SSR video (not started).
