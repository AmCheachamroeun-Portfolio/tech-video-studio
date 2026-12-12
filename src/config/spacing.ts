/**
 * Spacing and safe-area tokens for narrated 9:16 explainers (1080×1920).
 *
 * These are starting points for laying out a scene, not a grid to apply blindly: a crowded scene may
 * use the smaller end and a simple one more air. The older demos keep `PORTRAIT.safeArea` and
 * `STAGE` from `lib/layout.ts`.
 */

/** The right margin stays wide for the like / comment / share column of Reels, TikTok and Shorts. */
export const EXPLAINER_SAFE_AREA = { top: 220, bottom: 300, left: 72, right: 128 } as const;

export const SPACE = {
  /** Between the rows of a step list. */
  step: 12,
  /** Between side-by-side columns. */
  column: 28,
  /** Between two major groups, for example a browser and its step list. */
  group: 40,
  /** From the bottom of the title block to the first thing on the stage. */
  titleToContent: 36,
  /** From the lowest picture to the tallest caption that can show with it. */
  contentToCaption: 68,
} as const;

/** One line of 46 px Khmer caption at line height 1.65. */
export const CAPTION_LINE = 76;

export const EXPLAINER_BANDS = {
  titleTop: 232,
  /** Bottom of a title with its small second line. */
  titleBottom: 344,
  stageTop: 380,
  /** The caption block ends here and grows upward. */
  captionBottom: 1920 - EXPLAINER_SAFE_AREA.bottom,
} as const;

/** Lowest edge for pictures and presenter while captions of up to `lines` lines can show. */
export const stageBottom = (lines: 3 | 4 = 3) => EXPLAINER_BANDS.captionBottom - lines * CAPTION_LINE - SPACE.contentToCaption;

/** Equal side-by-side columns across the safe width. */
export const columns = (count: number, gap: number = SPACE.column) => {
  const width = Math.floor((1080 - EXPLAINER_SAFE_AREA.left - EXPLAINER_SAFE_AREA.right - gap * (count - 1)) / count);
  return Array.from({ length: count }, (_, i) => ({ x: EXPLAINER_SAFE_AREA.left + i * (width + gap), width }));
};
