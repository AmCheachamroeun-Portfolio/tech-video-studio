# PROGRESS — Tech Video Studio (handover for any AI agent)

_Last updated: 2026-12-12. Update after every milestone._

Read `AGENTS.md` first (rules), then this file (state).

## Current milestone: RedisExplained V2 (2026-12-12)

- Canonical import of `narration/redis-explained-v2.zip` to separate ignored `public/private/redis-explained-v2/`. Schema 1.0.0, SHA-256 and five byte-identical files verified. FFmpeg decoded 11,815,715 mono samples at 48 kHz (246.160729 s). Same approved script, 25 blocks, 24 pauses, seven sections. SRT and VTT match every canonical boundary and NFC caption. Original take retained.

- Switched config, caption generation and tests to V2. Rebuilt 68 caption pages using real pauses. Adjusted the second p021 break to keep the database names readable. Section start frames are 0, 579, 1780, 2545, 4646, 5537 and 6628. 80 packet movements including an opening round trip, directional labels, inactive routes at rest, refill before the price change and six app login attempts. Branding begins only in the 36-frame ending hold.

- Passed npm run check and npm run build. Verified V2 audio selection and 7,421 frames (4:07.367 at 30 fps) in [Studio](http://localhost:3000/RedisExplained). Sampled all seven sections, six transitions, Khmer captions and final branding. Within-block timing remains approximate. Next step is owner playback review before manual rendering (frames 0–7420). No production MP4 rendered.

## Previous milestone: RedisExplained · video 002 (2026-12-12)

- Canonical import of `narration/redis-explained.zip` to ignored `public/private/redis-explained` verified SHA-256 and schema 1.0.0. Five byte-identical files, six macOS entries ignored. Full FFmpeg decode clean, 16,193,781 samples at 48 kHz (337.3704375 s). 25 blocks, seven sections, 24 pauses. Both subtitle formats match every boundary and NFC line, and script matches. Generated 68 display pages with the pause matcher using Homebrew Python with NumPy.

- Registered RedisExplained and verified the live metadata at http://localhost:3000/RedisExplained. 10,158 frames at 30 fps (338.6 s) including a 1.2 s hold. One continuous shop, backend, Redis and database diagram follows narration blocks and pause boundaries. Within-block movements are illustrative, without word alignment. Covers repeated requests, RAM, miss, hit, compressed TTL, demand-driven refill, write-through cache update, login session, fictional OTP, app-enforced rate limit, persistence and storage tradeoffs. Personal reactions use the existing local pack.

- `npm run check` passed lint, TypeScript, 26 logic, 94 narration, 15 V3, 9 CSR, Redis checks for 68 caption pages, layout and 83 packet movements, and assets. `npm run build` passed. Confirmed Git ignores narration, ZIP and presenter. Studio review sampled all seven sections, transitions, long captions, price mismatch, login, OTP expiry, sixth attempt, storage and last frame 10157. Corrected the packet order during comparison, price loading and packet clearance. Left Studio at frame zero.
- Review with sound before export. Pause matching is approximate and a few captions span three lines. Full listening review and MP4 rendering remain pending. After approval, in Studio choose RedisExplained → Render → H.264 MP4, AAC enabled, 1080×1920 at 30 fps, scale 1×, all frames 0–10157, CRF 18, concurrency 2 (1 if memory is tight), output `out/redis-explained.mp4`.

## Previous milestone: CSR vs SSR V2 ready for Studio review (2026-12-12)

- The existing importer accepted `narration/csr-vs-ssr-v2.zip` with no warnings and verified the audio SHA-256. Imported all five files into the separate, git-ignored folder `public/private/csr-vs-ssr-v2/`. The original ZIP and extracted take remain available.
- FFmpeg decoded the entire WAV without errors. It contains 10,128,988 samples at 48 kHz (211.020583 s, rounded to 211021 ms in the package), with 25 blocks and 24 gaps.
- Activated the imported V2 folder in `CSRvsSSR`. Its 25 narration blocks drive the continuous stage, including requests and responses, product rendering, hydration, performance, SEO, use cases and takeaway. Retimed the five existing presenter appearances with the same beats. The existing 1.2 s hold gives **6,367 frames at 30 fps (212.233 s)**.
- Regenerated 42 display caption pages from V2 pause candidates. All five original imported files match the ZIP byte for byte. SRT and VTT match the canonical text and timing exactly, the script matches all 25 blocks and the text is NFC. Caption pagination preserves the original text.
- Verified locally: `npm run check` passed (lint, TypeScript, 26 logic, 94 narration, 15 Demo V3, nine CSR tests, and asset checks). The Remotion bundle built successfully. Reused Studio at `http://localhost:3000/CSRvsSSR` and reviewed representative frames across all six scenes with the personal presenter and Khmer-English captions, plus transitions and frame 6366. The active timeline loads the V2 WAV, brief playback advanced the playhead, and the final visual remains on screen through the hold. All three demo previews still open with their existing durations (450, 1320 and 699 frames). Left CSRvsSSR open at frame 0.
- V1 ZIP checksum matches the pre-integration check, and both existing CSR exports remain in place. Future V2 render and probe commands target `out/csr-vs-ssr-v2.mp4`. This milestone ends at the Studio preview.
- **Next action:** owner reviews playback with sound, especially the caption changes at pauses and the four-line p020 caption on a phone. Studio still displays its known default-props warning. The CLI browser launch failed during setup, so export-path rendering stability remains unverified for V2.

## Latest milestone: Mac render fixed, video 001 rendered (2026-12-11)
**Next action:** the owner watches `out/csr-vs-ssr-final.mp4` with sound and checks it on a phone before publishing.

**Symptom:** every render from Studio failed with "Protocol error (Runtime.callFunctionOn): Target closed", including the ten-frame `RenderSmoke`, so the video code was not the cause.

**Root cause**
- Confirmed (macOS crash reports of 2026-12-11, 18:05–18:08): the helper processes of Remotion's own `chrome-headless-shell` (158.0.8127.2) abort in `base::i18n::InitializeICU()` (SIGABRT) while starting, and the browser connection then closes. macOS 26.5, arm64.
- Likely, not proven: the browser sits under `node_modules` inside `~/Documents`, and macOS privacy protection stops its helpers from reading its data file. Studio had been started from VS Code.

**Solution** (`remotion.config.ts` only; no application code changed, nothing copied, moved or downloaded, no security option added)
- On macOS, when `/Applications/Google Chrome.app` exists, render with it (`setBrowserExecutable` + `setChromeMode("chrome-for-testing")`). Otherwise Remotion's default is unchanged. Remotion starts it with its own temporary profile. Studio picked this up without a restart.

**Verified (actually run on the Mac, through Studio's Render button, default concurrency 7)**
- `RenderSmoke` 10 frames: rendered. `CSRvsSSR` frames 0–149 (`out/csr-test.mp4`): rendered; frames and audio checked. No new crash reports.
- `out/csr-vs-ssr-final.mp4` (H.264, CRF 16): `scripts/probe-video.mjs --size 1080x1920 --fps 30 --seconds 219 --audio required` passed. H.264 High, 1080×1920, 30 fps, 6570 frames, 219.0 s; AAC LC 48 kHz, 2 channels; 96,277,451 bytes; SHA-256 `86fe44b1…9f53b89`. Full decode without errors.
- Audio against `narration.wav`: lag 0.0 ms, gain 0.999, correlation 0.99998, silent tail.
- Fourteen frames spread across the video: presenter, Khmer captions, new spacing present.

**Not verified:** nobody has listened to it; phone check under Reels/TikTok overlays; the command-line route (`npm run render:csr`) with this setting; MP4 renders of the demo compositions. Pixel format is `yuvj420p` (Remotion's default with JPEG frames).

## Previous milestone: CSRvsSSR vertical spacing refinement (2026-12-11)

**Changed** (layout only: narration, timing of captions, wording and teaching content are untouched)
- New tokens `src/config/spacing.ts`; guidelines in `docs/VISUAL_STORYTELLING.md`.
- Captions: bottom edge moved from y 1465 to 1620 (300 px bottom safe area); weight 700 → 600 with heavier emerald terms; size 46 px and line height unchanged.
- Every section re-spaced: lower and further apart under the title, comparison columns 20 → 28 px apart, step rows 8 → 12–16 px, pictures at least about 60 px above the tallest caption.
- Brief overlaps removed (small timing or position changes): entry into hydration, request/response labels under the flying files, SEO documents over the leaving browsers, the "Good fit: CSR" label sliding through the examples.
- Studio `showSafeArea` now draws this video's own regions (`guide` in its config).

**Verified (actually run, cloud copy)**
- eslint and tsc clean; 26 logic + 94 narration + 15 V3 + 9 CSR tests passed; asset check OK (stand-in presenter images).
- Layout scan of every sixth frame with captions removed: pictures stay at y 240–1344, at least 62 px above that moment's caption text; sides 72–964 (the 964 is one window leaving the frame as CSR begins).
- Seven frames from the four existing demo compositions are pixel-identical.

**Verified on the Mac (2026-12-11)**
- All 48 transferred files match the cloud copy byte for byte; `tsc --noEmit` and `eslint src` clean; private files still git-ignored.
- Studio (`http://localhost:3000/CSRvsSSR`) shows the new layout. Sample frames in the hook, hydration, performance, SEO and takeaway with the real presenter photos: no overlap; no console errors.

**Not verified**
- Playback with sound; a phone check under Reels/TikTok overlays.

**Known, left as before:** for about half a second the API and database cards touch while moving into SSR, and the two browsers touch while splitting into the comparison. Captions p001, p014 and p020 still wrap to four lines.

## Previous milestone: production video 001, CSR vs SSR (2026-12-10 to 11)
Details, files, commands and review checklist: `docs/CSR_VS_SSR.md`.

**Done**
- Narration `narration/csr-vs-ssr.zip` validated read-only and extracted byte for byte into `public/private/csr-vs-ssr/` (git-ignored): CRC OK, no unsafe entries, SHA-256 matches, 48 kHz mono 24-bit, 217.78 s decoded, 25 blocks in 6 sections, SRT/VTT/script agree, Khmer is NFC. Loudness -16.8 LUFS, peak -0.9 dBFS (left unchanged).
- Composition `CSRvsSSR` (6570 frames, 219.0 s): one continuous stage, no progress or chapter UI, 40 caption pages split only at real pauses, five presenter appearances.
- Standards: `docs/EDUCATIONAL_CONTENT_STANDARD.md`, `docs/VISUAL_STORYTELLING.md`.

**Verified (actually run)**
- In a cloud Linux copy of the sources: eslint and tsc clean; 26 logic + 94 narration + 15 V3 + 8 CSR tests passed; asset check OK (with stand-in presenter images). Seven frames from the four existing demo compositions are pixel-identical to before.
- On the Mac VM: `tsc --noEmit` clean.
- Review frames: every caption page and the main transitions, with stand-in presenter shapes.

**Not verified**
- `out/csr-vs-ssr.mp4` does not exist yet, so it has not been probed.
- Nobody has listened to the video in sync. `npm run` scripts that need esbuild were not run on the Mac.

**Where the render stood then:** no MP4 yet. Superseded by the latest milestone.

## Previous milestone: Phase 8 — Demo V3, narration-driven (2026-12-10)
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

## Render blocker (resolved 2026-12-11, history below)
The cause and fix are in the latest milestone at the top.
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
