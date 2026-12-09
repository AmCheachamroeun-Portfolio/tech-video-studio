# PROGRESS — Tech Video Studio (handover for any AI agent)

_Last updated: 2026-12-09 (Foundation V2 code complete; MP4 render still blocked). Update after every milestone._

Read `AGENTS.md` first (rules), then this file (state).

## Current milestone
Foundation Refinement V2 and Multi-Agent Compatibility. All code and docs are written. **The only open item is rendering the MP4 on the user's Mac.**

## Status
| Area | Status |
| --- | --- |
| V1 foundation (components, captions, audio, scripts, V1 demo) | DONE |
| Mint & Emerald theme + grid background (default, `lightTheme` kept) | DONE, seen in Studio |
| Layout safeguards, Grace clipping fix (`BrowserWindow`, `layout.ts`, geometry tests) | DONE, seen in Studio |
| Caption redesign (plain/marker/pill/dark, 2-line fit check) | DONE |
| Presenter system (10 poses, image assets, placeholder SVG) | DONE (placeholder art) |
| `TechStudioDemoV2` (6 scenes, 44 s = 1320 frames, silent) | DONE, previewed in Studio only |
| Regression tests (21 self-tests) | DONE, all passed (run via tsc+node in the Linux VM) |
| AGENTS.md / CLAUDE.md / GEMINI.md / `.gemini/settings.json` / docs/AGENTS_SETUP.md | DONE (mechanisms checked in docs, not by launching each agent) |
| README, docs/COMPONENTS.md, docs/PRESENTER.md | DONE |
| `render:doctor` diagnostic script | DONE, not yet run on the Mac |
| **MP4 render of Demo V2 and ffprobe verification** | **NOT DONE — headless Chrome "Target closed" on the user's Mac** |
| Frame-by-frame check of transitions and rendered Khmer | NOT DONE (needs a render) |
| Native-speaker review of the Khmer sample captions | NOT DONE |

## Render blocker (unresolved)
"ProtocolError: Runtime.callFunctionOn: Target closed" happens even for the trivial `RenderSmoke` composition. The cached headless shell is a valid arm64 Mach-O. `--concurrency=1` and `--gl=angle` did not help. The agent VM cannot run the Mac's Chrome, so the cause is unknown.
On the Mac run: `npm run render:doctor` (then `-- --reinstall-browser` if suggested), then `npm run render:demo:v2`, then `npm run probe:demo:v2`. Do not disable security protections to bypass it. Record the doctor output here.

## Verification log (what actually ran)
- `tsc --noEmit`: clean. `eslint src`: clean. `verify:assets`: OK (presenter image-set check included).
- Self-tests: 21/21 passed, compiled with tsc and run with node in the Linux VM (the Mac esbuild binary cannot run there). `npm run test:logic` itself was not run in the VM.
- Studio preview (built-in browser): all six V2 scenes inspected; three layout issues found and fixed (chip spacing, rows→JSON chip, duplicated Khmer line, orphaned "out.").
- No MP4 exists; no ffprobe result exists.

## Findings
- Skills: `skills-lock.json` lists 14; `.agents/skills/` has the same 14 (SKILL.md in each); `.claude/skills` → `../.agents/skills`. `computedHash` not reproducible here, so hash-level mismatch is unverified. Nothing reinstalled.
- Git: single commit `73ea268`; all V1 and V2 work is uncommitted (rule: never auto-commit).
- `node_modules` has four pure-JS Remotion packages copied by hand (`@remotion/fonts`, `transitions`, `motion-blur`, `shapes`). Run `npm install` on the Mac.
- White on emerald `#07876D` is 4.47:1: only large bold labels may use it; small text uses `emeraldInk`.

## Approved vs provisional
Approved: palette tokens, Inter/Kantumruy Pro/mono, pacing ranges, caption rules, presenter requirements, silent demo, no new services. Provisional (needs review): helper colours (`emeraldInk`, `amberInk`, steel blue), band positions in `STAGE`, the placeholder character, V2 scene timing and Khmer wording, caption size 48 px.

## Environment notes
- Agent VM is Linux aarch64; Mac binaries (esbuild, Chrome) cannot run. Project path has spaces: always quote it.
- Test trick: `npx tsc scripts/selftest.ts --outDir /tmp/st --module commonjs --moduleResolution node --target es2022 --skipLibCheck --esModuleInterop --jsx react-jsx --noEmit false --rootDir . --types node,react && ln -sfn "$PWD/node_modules" /tmp/st/node_modules && node /tmp/st/scripts/selftest.js`

## Hard constraints
No database/auth/backend/cloud/paid APIs/other TTS/Edge TTS; do not touch the voice-cloning project; no auto commit/push/deploy; no CSR vs SSR video yet; never claim a render without the verified MP4.

## Next actions
1. User: `npm install`, `npm run render:doctor`, `npm run render:demo:v2`, `npm run probe:demo:v2`.
2. Review Demo V2 (pacing, presenter, captions); get Khmer wording reviewed.
3. Replace placeholder presenter art if wanted (docs/PRESENTER.md).
4. Only then plan the CSR vs SSR video.
