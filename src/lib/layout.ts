import { PORTRAIT } from "../config/formats";

export type Rect = { id: string; x: number; y: number; width: number; height: number };

export const rect = (id: string, x: number, y: number, width: number, height: number): Rect => ({ id, x, y, width, height });
export const centerRect = (id: string, cx: number, cy: number, width: number, height: number): Rect =>
  rect(id, cx - width / 2, cy - height / 2, width, height);

export const bottom = (r: Rect) => r.y + r.height;
export const right = (r: Rect) => r.x + r.width;

/** True when two rects overlap by more than `tolerance` px on both axes. */
export const overlaps = (a: Rect, b: Rect, tolerance = 0): boolean =>
  a.x + tolerance < right(b) && right(a) - tolerance > b.x && a.y + tolerance < bottom(b) && bottom(a) - tolerance > b.y;

/** Every pair of rects that overlap. Used by layout regression tests. */
export const findOverlaps = (rects: Rect[], tolerance = 0): [string, string][] => {
  const found: [string, string][] = [];
  for (let i = 0; i < rects.length; i++) {
    for (let j = i + 1; j < rects.length; j++) {
      if (overlaps(rects[i], rects[j], tolerance)) {
        found.push([rects[i].id, rects[j].id]);
      }
    }
  }
  return found;
};

export const contains = (outer: Rect, inner: Rect): boolean =>
  inner.x >= outer.x && inner.y >= outer.y && right(inner) <= right(outer) && bottom(inner) <= bottom(outer);

/** The 1080×1920 rectangle that social-media UI leaves free. */
export const safeRect = (format = PORTRAIT): Rect =>
  rect(
    "safe",
    format.safeArea.left,
    format.safeArea.top,
    format.width - format.safeArea.left - format.safeArea.right,
    format.height - format.safeArea.top - format.safeArea.bottom,
  );

/**
 * Vertical plan for 9:16 explainer scenes (1080×1920). Everything is a band, so content,
 * presenter and captions cannot collide:
 *
 *   220  ── safe top
 *        headline band (one line + one small line)
 *   400
 *        stage (diagrams)
 *  1010
 *        presenter band (bust, bottom-aligned)
 *  1285  ── caption top
 *        caption band (max two lines)
 *  1450  ── caption bottom (= 1920 − 470)
 *  1480  ── safe bottom (platform UI below)
 */
export const STAGE = {
  headline: rect("headline", 72, 232, 880, 140),
  stage: rect("stage", 72, 380, 880, 630),
  presenter: rect("presenter", 72, 1010, 880, 275),
  caption: rect("caption", 72, 1285, 880, 165),
} as const;

/** Rough size of the browser window that lists `rows` users, so it always fits its content. */
export const USER_LIST = {
  chrome: 76,
  border: 4,
  padding: 24,
  rowHeight: 54,
  rowGap: 10,
} as const;

export const browserHeightFor = (rows: number): number => {
  const u = USER_LIST;
  return u.chrome + u.border * 2 + u.padding * 2 + rows * u.rowHeight + Math.max(0, rows - 1) * u.rowGap;
};
