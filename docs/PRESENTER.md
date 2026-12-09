# Presenter system

A small host character that reacts beside the diagram (thinking, pointing, surprised…). It sits in its own band between the stage and the captions, so it never covers either. It is optional per scene and per video. There is **no lip sync** and no facial animation: reactions are whole-pose changes that follow scene timing.

## Presenters

| Kind | What it is | Files |
| --- | --- | --- |
| `personal` (**default, approved**) | Your own reaction pack: six transparent portraits | `public/presenters/personal/<pose>.png` (git-ignored) |
| `anime` | Original illustrated placeholder, drawn in code | none |

Switch the presenter:

- Per project: `defaultPresenterKind` in `src/config/presenters.ts`.
- Per video / per preview: the `presenter` prop of the composition (`"personal" | "anime" | "none"`). It is editable in Studio's props panel and set in `Root.tsx` `defaultProps`.
- Per `<Presenter>`: `kind="anime"`, or `assets={{ kind: "images", dir: "presenters/<name>", ... }}` for another pack.

If the personal files are missing (for example on a fresh clone), the presenter falls back to the anime placeholder so nothing breaks. `npm run verify:assets` warns about it.

## The approved personal pack

Poses in the pack: `neutral`, `thinking`, `pointUpRight`, `surprised`, `explaining`, `confident`. They came from one 3×2 reaction sheet (top row neutral, thinking, pointing diagonally up and to the right; bottom row surprised, explaining, confident).

The poses the pack does not have fall back automatically (`POSE_FALLBACKS` in `src/components/presenter/poses.ts`):

| Asked for | Shown |
| --- | --- |
| `pointUp`, `pointRight` | `pointUpRight` |
| `pointUpLeft`, `pointLeft` | `explaining` (or a mirrored `pointUpRight`, see below) |
| `happy` | `confident` |
| `confused` | `thinking` |
| anything missing | `neutral` |

### Optional mirroring (up-left point)

`pointUpRight` is the default pointing reaction. For a presenter standing at the bottom-right, pointing up-left reads better, so the pack lists `PERSONAL_MIRRORS = { pointUpLeft: "pointUpRight" }` in `src/config/presenters.ts`. It is **off unless you ask**: put `allowMirror` on the `<Presenter>`. Without it, `pointUpLeft` falls back to `explaining`, so a photo never points the wrong way by accident. The original PNG is never modified; the picture is flipped on screen with `scaleX(-1)`, which also flips the face, so use it for short gestures. For a true left-pointing photo, add `pointUpLeft.png` (or `pointLeft.png`) and list the name in `PERSONAL_POSES`; no flip is then used.

### When to use which pose

| Pose | Use for |
| --- | --- |
| neutral | introduction, standby |
| thinking | questions and problems |
| pointUpRight (default) / pointUpLeft (mirrored) | directing attention to a diagram element (`pointAt` picks the direction from the target's side) |
| explaining | technical explanations |
| surprised | important discoveries and misconceptions |
| confident | conclusions and takeaways |

Do not force the presenter into every scene. Demo V2 hides him while the data table fills the stage.

## Using `<Presenter>`

```tsx
<Presenter
  kind="personal"                 // optional, default comes from the config
  side="left"                     // "left" | "right" (bottom corners of the presenter band)
  scale={0.92}                    // 1 = band height (275 px)
  anchor={{ x: 300, y: 1285 }}    // optional: bottom-centre in canvas px
  offset={{ x: 0, y: 0 }}
  visible                         // false hides it
  opacity={1}                     // 0..1, multiplies the entrance/exit fade
  allowMirror                     // optional: lets pointUpLeft use a flipped pointUpRight
  enterAt={18} exitAt={600}       // global frames; rises in, sinks out (no bounce)
  idle                            // 1.5 px breathing only
  timeline={[
    { at: 0, pose: "neutral" },
    { at: 96, pose: "thinking" },
    { at: 190, pointAt: { x: 690, y: 540 } },   // pointUpRight for a target on the right, pointUpLeft (mirrored) on the left; pointUp only for a target straight above
  ]}
/>
```

Poses are timed by frames, not speech. When real narration timestamps exist, move the keyframes to match them. Pose changes crossfade over 12 frames; heads are aligned in every image so nothing jumps. The bottom edge fades out softly so the cut-off chest blends into the background above the captions.

The Demo V2 plan is data: `src/compositions/demoV2/presenterPlan.ts` (tested by `npm run test:logic`, including "stays inside its band and keeps clear of diagrams and captions").

## Local asset setup (personal pack)

The pack is personal, so **it is not committed**. `.gitignore` excludes `public/presenters/personal/` and `public/presenters/source/`. To set it up on a machine:

1. Put your reaction sheet at `public/presenters/source/presenter-reactions.png` (3 columns × 2 rows, same order as above). The original is never modified. The script also accepts the old file name `resenter-reactions.png`.
2. Run the local cut-out (nothing is uploaded; needs `python3`, `numpy`, `opencv-python`):
   ```bash
   npm run presenter:cutout        # = python3 scripts/presenter-cutout.py --preview
   ```
   It writes `public/presenters/personal/<pose>.png` plus contact sheets in `public/presenters/personal/_preview/` (your face on mint, dark and black backgrounds, so you can check the edges).
3. `npm run verify:assets` checks that all six poses exist, share one size, have transparency, and that `PERSONAL_IMAGE_SIZE` in `src/config/presenters.ts` matches the files. If the script reports a new canvas size, update `PERSONAL_IMAGE_SIZE`.

Or copy an existing `personal/` folder from another machine.

### What the cut-out does (and does not do)

Cuts the six cells, removes the grey studio backdrop and the grid lines, keeps fine hair and finger edges by colour un-mixing (no grey halo), and gives every pose the same head size and position on one shared canvas (currently 520×469 px, trimmed to the shortest pose's flat bottom). It does **not** redraw, retouch, beautify or regenerate anything: pixels are only cut out, scaled by one uniform factor per pose (0.96–1.0) and placed.
Known limits: the source sheet is only ~506 px per cell, so the portraits are not high-resolution, and each picture was cut flat at the chest in the source, so the bottom edge is a straight crop (hidden by the fade). The hands in `explaining` and `pointUpRight` reach that bottom edge.

## Adding or replacing poses (future videos)

1. Photograph or generate the new pose with a plain, evenly lit, light grey backdrop and the same framing as the existing ones (head at the same size, shoulders at the bottom).
2. To **replace** a pose, overwrite `public/presenters/personal/<pose>.png` with a transparent PNG of the same size (520×469) and the same head position. Re-run `npm run verify:assets`.
3. To **add** a pose that is already one of the ten names (`pointLeft`, `pointUp`, `happy`, `confused`): save it as `<pose>.png` in the same folder and add the name to `PERSONAL_POSES` in `src/config/presenters.ts`. Automatic fallback stops for that pose.
4. For a new sheet, add the pose names to `POSES` at the top of `scripts/presenter-cutout.py` in reading order, and adjust the cell grid if it is not 3×2.
5. For a completely different presenter (another person or style): make a folder `public/presenters/<name>/` with at least `neutral.png`, and add an entry next to `personal` in `src/config/presenters.ts`.

### Image requirements

| Item | Recommendation |
| --- | --- |
| Format | PNG (or WebP) with a real alpha channel |
| Size | one size for all poses; the approved pack is 520×469 px |
| Alignment | same head size and position in every pose; shoulders at the bottom edge |
| Names | exactly: neutral, thinking, pointLeft, pointRight, pointUp, pointUpRight, pointUpLeft, explaining, surprised, confused, happy, confident |
| Missing pose | falls back as in the table above; `neutral` is required |

Only use images you own or have the right to use. No external AI image services are used by the studio.

## Reusing the cut-out workflow (Claude, Codex, Gemini)

All three agents follow the same steps; nothing needs an external service:

1. Read `AGENTS.md` (§10, §14) and this file.
2. Confirm the sheet is `public/presenters/source/presenter-reactions.png`; do not edit it (record its `sha256sum` before and after).
3. If the pose order or grid changed, edit `POSES` / the cell grid at the top of `scripts/presenter-cutout.py`.
4. `npm run presenter:cutout`, then look at `public/presenters/personal/_preview/sheet_{mint,dark,black}.png` (hair, fingertips and the bottom edge).
5. Update `PERSONAL_POSES` and `PERSONAL_IMAGE_SIZE` in `src/config/presenters.ts` if names or size changed.
6. `npx tsc`, `npx eslint src`, `npm run test:logic` (or the tsc+node trick from PROGRESS.md in a Linux sandbox), `npm run verify:assets`.
7. Check frames in Studio, then render and run ffprobe. Never claim a render without the verified MP4.

## Publishing

Personal photos are not published with the repository. If you ever want to publish the pack (for example in a public template), remove the two lines from `.gitignore` deliberately; nothing here does it for you.
