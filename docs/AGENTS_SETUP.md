# Working with different AI agents

One set of instructions, no duplication.

| File | Purpose |
| --- | --- |
| `AGENTS.md` | Canonical project rules (architecture, identity, pacing, safe zones, verification, restrictions) |
| `CLAUDE.md` | Imports `AGENTS.md` with `@AGENTS.md` (Claude Code) |
| `GEMINI.md` | Short pointer to `AGENTS.md` (Gemini CLI, Antigravity) |
| `.gemini/settings.json` | `context.fileName` makes Gemini CLI load `AGENTS.md` too |
| `PROGRESS.md` | Handover: status, findings, next action. Update it after each milestone |
| `.agents/skills/` | The shared Remotion skills (14, listed in `skills-lock.json`) |
| `.claude/skills` | Symlink to `../.agents/skills` so Claude Code finds the same skills |

## How each agent finds things

- **Claude Code**: reads `CLAUDE.md` (which imports `AGENTS.md`) and `.claude/skills/` (symlink).
- **Codex**: reads `AGENTS.md`; it looks for skills in `.agents/skills` from the working folder up to the repository root.
- **Gemini CLI**: reads `GEMINI.md`, plus `AGENTS.md` through `.gemini/settings.json`; skills are discovered in `.agents/skills/` (alias of `.gemini/skills/`).
- **Antigravity**: reads workspace `AGENTS.md` and `GEMINI.md`; skills in `.agents/skills/`. Open the project root as the workspace, because it scans only a limited depth.

These mechanisms were checked against each tool's documentation on 2026-12-09. They were **not** exercised by launching each agent from this environment. If one tool does not pick up the files, check its version and the table above.

## Switching agents

1. Tell the new agent to read `AGENTS.md` and `PROGRESS.md` first.
2. Make sure `PROGRESS.md` says what is done, what is blocked and what to do next.
3. Do not reinstall or overwrite `.agents/skills/`. The `computedHash` values in `skills-lock.json` come from the skills CLI and could not be reproduced here; the names and folders match (14/14).
4. Never let an agent commit, push or deploy without being asked.

## If symlinks are a problem (Windows)

`.claude/skills` is a symlink. If your tooling dislikes symlinks, copy nothing: point the agent at `.agents/skills/` directly, or recreate the link with `mklink /D`.
