import { browserHeightFor, centerRect, Rect, STAGE } from "../../lib/layout";
import { jsonCardHeight, dataTableHeight } from "../../components/diagrams/data";

/**
 * Stage geometry for TechStudioDemoV3 as data, so the layout tests can check every moment without a
 * browser. Built on the approved V2 positions: browser top right, server bottom left, database bottom right.
 */
const BROWSER_HEIGHT = browserHeightFor(3);

export const GEO = {
  browser: { x: 690, y: STAGE.stage.y + BROWSER_HEIGHT / 2, width: 520, height: BROWSER_HEIGHT },
  /** The browser steps back to this size and place while the server talks to the database. */
  miniBrowser: { x: 250, y: 482, scale: 0.55 },
  clientTag: { x: 862, y: STAGE.stage.y + BROWSER_HEIGHT },
  server: { x: 280, y: 910, width: 300, height: 200 },
  db: { x: 800, y: 910, width: 300, height: 200 },
  gate: { x: 272, y: 718, width: 260, height: 84 },
  directionTag: { x: 214, y: 566 },
  /** The records table is drawn at `scale` around its centre so it reads on a phone. */
  records: { x: 740, y: 586, width: 340, scale: 1.2 },
  json: { x: 705, y: 868, width: 490, fontSize: 28, lineHeight: 42 },
  /** Request goes down the left lane, the response comes back up the right lane. */
  requestPath: [
    { x: 424, y: 470 },
    { x: 205, y: 470 },
    { x: 205, y: 804 },
  ],
  requestPacket: [
    { x: 205, y: 480 },
    { x: 205, y: 776 },
  ],
  responsePath: [
    { x: 340, y: 804 },
    { x: 340, y: 610 },
    { x: 424, y: 610 },
  ],
  responsePacket: [
    { x: 340, y: 776 },
    { x: 340, y: 626 },
  ],
  queryPath: [
    { x: 436, y: 862 },
    { x: 644, y: 862 },
  ],
  rowsPath: [
    { x: 644, y: 958 },
    { x: 436, y: 958 },
  ],
} as const;

const center = (id: string, c: { x: number; y: number }, width: number, height: number): Rect => centerRect(id, c.x, c.y, width, height);

export const rects = {
  browser: center("browser", GEO.browser, GEO.browser.width, GEO.browser.height),
  miniBrowser: center("miniBrowser", GEO.miniBrowser, GEO.browser.width * GEO.miniBrowser.scale, GEO.browser.height * GEO.miniBrowser.scale),
  server: center("server", GEO.server, GEO.server.width, GEO.server.height),
  db: center("db", GEO.db, GEO.db.width, GEO.db.height),
  gate: center("gate", GEO.gate, GEO.gate.width, GEO.gate.height),
  records: center("records", GEO.records, GEO.records.width * GEO.records.scale, dataTableHeight(3, true) * GEO.records.scale),
  json: center("json", GEO.json, GEO.json.width, jsonCardHeight(5, true, GEO.json.lineHeight)),
};

/** The cards that are visible together in each beat, plus headline, presenter and caption bands. */
const bands = [STAGE.headline, STAGE.presenter, STAGE.caption];
export const beatLayouts: Record<string, Rect[]> = {
  hook: [...bands, rects.browser, rects.gate, rects.server],
  request: [...bands, rects.browser, rects.gate, rects.server],
  process: [...bands, rects.miniBrowser, rects.gate, rects.server, rects.db, rects.records],
  response: [...bands, rects.browser, rects.gate, rects.server, rects.json],
  takeaway: [...bands, rects.browser, rects.gate, rects.server, rects.db],
};
