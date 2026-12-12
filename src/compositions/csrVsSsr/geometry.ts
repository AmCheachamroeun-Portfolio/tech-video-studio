import { columns, EXPLAINER_BANDS, stageBottom } from "../../config/spacing";
import { box } from "../../lib/keyframes";

/**
 * Positions as data (canvas 1080×1920). Safe area x 72…952, y 220…1620 (see `config/spacing.ts`).
 * Bands: title 232…344 · stage 380…1324 (…1248 while a four-line caption can show) · captions end at 1620.
 */
export const CENTER = 512;
export const TITLE_TOP = EXPLAINER_BANDS.titleTop;
export const STAGE_BOTTOM = stageBottom(3);
/** Hook, performance and the SSR examples play under four-line captions. */
export const STAGE_BOTTOM_TALL = stageBottom(4);

/** The two comparison columns, and their centre lines. */
export const COLUMNS = columns(2);
export const COLUMN_CENTERS = COLUMNS.map((c) => c.x + c.width / 2);
const [L, R] = COLUMNS;
/** The three CSR examples when they step up into one row. */
const THIRDS = columns(3, 24);

/** The main browser: one window that moves and resizes through the whole story. */
export const BROWSER = {
  hookLeft: box(L.x, 456, L.width, 492),
  hookRight: box(R.x, 456, R.width, 492),
  csr: box(102, 404, 820, 500),
  ssr: box(102, 392, 820, 420),
  hydration: box(72, 392, 880, 560),
  compareLeft: box(L.x, 460, L.width, 428),
  compareRight: box(R.x, 460, R.width, 428),
  combine: box(72, 456, 880, 520),
  takeLeft: box(L.x, 456, L.width, 300),
  takeRight: box(R.x, 456, R.width, 300),
} as const;

/* The rightmost cards stop short of the margin: their status badge overhangs the corner. */
export const SERVER_ROW = {
  server: box(82, 1090, 280, 214),
  api: box(422, 1090, 240, 214),
  db: box(722, 1090, 206, 214),
} as const;

/** SSR: the server grows into the place where the page is built. */
export const SSR_ROW = {
  server: box(72, 946, 590, 372),
  api: box(710, 946, 222, 172),
  db: box(710, 1146, 222, 172),
} as const;

export const TAKE_SERVER = {
  left: box(165, 866, 240, 148),
  right: box(619, 866, 240, 148),
} as const;

export const MINI = {
  dashboard: box(L.x, 456, L.width, 290),
  internal: box(R.x, 456, R.width, 290),
  tasks: box(299, 774, L.width, 290),
  csrRow: THIRDS.map((c) => box(c.x, 474, c.width, 188)),
  shop: box(L.x, 776, L.width, 232),
  news: box(R.x, 776, R.width, 232),
  pages: box(299, 1032, L.width, 216),
};

/** Performance step lists, below the two browsers. */
export const COMPARE_STEPS = { y: 948, rowHeight: 62 } as const;

/** Where the presenter stands: its feet line sits above the caption region. */
export const PRESENTER_BOTTOM = 1316;
export const PRESENTER_SCALE = 1;
/** Higher in the hook, whose first caption needs four lines. */
export const PRESENTER_HOOK_BOTTOM = STAGE_BOTTOM_TALL;
export const PRESENTER_SIZE = { width: 275 * (520 / 469) * PRESENTER_SCALE, height: 275 * PRESENTER_SCALE };
