# PROGRESS — Tech Video Studio (handover for any AI agent)

_Last updated: 2026-12-09 (Foundation V2 started). Update after every milestone._

## Current milestone
Foundation Refinement V2: Mint & Emerald theme, layout safeguards, caption redesign, presenter system, `TechStudioDemoV2` (How an API Works, ~42 s), multi-agent files, render-blocker investigation.

## Status
| Area | Status |
| --- | --- |
| V1 foundation (components, captions, audio, scripts, demo) | DONE, previews in Studio |
| tsc / eslint / verify:assets on V1 | passed on 2026-12-09 (see "Verification log") |
| V1 MP4 render | NOT DONE — headless Chrome crash "Target closed" on user's Mac |
| Mint & Emerald theme | pending |
| Layout safeguards + Grace clipping fix | pending |
| Caption redesign | pending |
| Presenter system | pending |
| TechStudioDemoV2 | pending |
| AGENTS.md / CLAUDE.md / GEMINI.md | pending |
| README/docs update | pending |

## Findings so far
- Skills: `skills-lock.json` lists 14 skills; `.agents/skills/` has the same 14 folders (each with SKILL.md). `.claude/skills` is a symlink to `../.agents/skills`. No name mismatch. The `computedHash` algorithm belongs to the skills CLI and could not be reproduced here, so hash-level mismatch is unverified. Nothing was reinstalled or overwritten.
- Chrome headless shell cached at `node_modules/.remotion/chrome-headless-shell/158.0.8127.2-remotion-v3/mac-arm64/...` is a valid Mach-O arm64 binary (307,576,560 bytes). Cause of "Target closed" still unknown.
- Git: single commit `73ea268`; V1 work is uncommitted (user rule: never auto-commit).
- The project's `node_modules` had four pure-JS Remotion packages copied in by hand during V1 (`@remotion/fonts`, `transitions`, `motion-blur`, `shapes`). User should run `npm install` on the Mac.

## Environment notes for agents
- The agent VM is Linux aarch64; it cannot launch the Mac's Chrome and its `node_modules` binaries (esbuild) are Mac builds ("Exec format error"). Run `tsc`/`eslint` there; run `test:logic` and renders on the Mac.
- Project path contains spaces; always quote it.

## Hard constraints (from the user)
No database/auth/backend/cloud/paid APIs/new TTS/Edge TTS; do not touch the voice-cloning project; no auto commit/push/deploy; no CSR vs SSR video yet; never claim a render unless the MP4 exists and ffprobe verified it.

## Commands
`npm run studio`, `npm run render:demo`, `npm run check`, `npm run probe -- out/x.mp4 --size 1080x1920 --fps 30 --seconds N`.

## Recommended next action
Continue the pending rows above in order; keep this file current.
