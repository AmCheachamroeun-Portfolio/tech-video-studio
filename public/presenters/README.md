# Presenter images

Two presenters ship with the studio:

- `personal` (default): the owner's reaction pack in `public/presenters/personal/<pose>.png`. **Git-ignored**, so a fresh clone does not have it.
- `anime`: an original placeholder drawn in code. Needs no files.

If the personal files are missing, videos fall back to the anime placeholder instead of failing, and `npm run verify:assets` prints a warning.

The personal pack has six poses (neutral, thinking, pointUpRight, surprised, explaining, confident) at 520×469. Never commit or upload these files.

Local setup, replacing poses and adding a new pack: see docs/PRESENTER.md.
