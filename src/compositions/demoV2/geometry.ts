import { browserHeightFor, centerRect, findOverlaps, Rect, STAGE } from "../../lib/layout";

/**
 * Scene geometry for TechStudioDemoV2 as data. Scenes read these numbers, and the layout
 * regression test (npm run test:logic) checks that nothing overlaps or leaves the safe area.
 */
const BROWSER_HEIGHT = browserHeightFor(3);

export const GEO = {
  browser: { x: 690, y: STAGE.stage.y + BROWSER_HEIGHT / 2, width: 520, height: BROWSER_HEIGHT },
  server: { x: 280, y: 910, width: 300, height: 200 },
  db: { x: 800, y: 910, width: 300, height: 200 },
  app: { x: 690, y: 640, width: 260, height: 200 },
  table: { x: 512, y: 520, width: 560 },
  /** Lanes (canvas x / y). Request goes out on the left lane, response returns on the right lane. */
  requestLaneX: 262,
  responseLaneX: 345,
  sqlLaneY: 862,
  rowsLaneY: 958,
} as const;

export const rects = {
  browser: centerRect("browser", GEO.browser.x, GEO.browser.y, GEO.browser.width, GEO.browser.height),
  server: centerRect("server", GEO.server.x, GEO.server.y, GEO.server.width, GEO.server.height),
  db: centerRect("db", GEO.db.x, GEO.db.y, GEO.db.width, GEO.db.height),
  app: centerRect("app", GEO.app.x, GEO.app.y, GEO.app.width, GEO.app.height),
};

/** Everything that exists at the same time in a scene. */
export const sceneLayouts: Record<string, Rect[]> = {
  request: [STAGE.headline, rects.browser, rects.server, STAGE.presenter, STAGE.caption],
  process: [STAGE.headline, rects.browser, rects.server, rects.db, STAGE.presenter, STAGE.caption],
  hook: [rects.app, rects.server, STAGE.presenter, STAGE.caption],
  data: [rects.server, rects.db, STAGE.presenter, STAGE.caption],
  response: [STAGE.headline, rects.browser, rects.server, STAGE.presenter, STAGE.caption],
};

export const layoutOverlaps = (name: keyof typeof sceneLayouts): [string, string][] => findOverlaps(sceneLayouts[name]);
