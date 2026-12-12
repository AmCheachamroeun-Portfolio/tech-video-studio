import React from "react";
import { AbsoluteFill, useCurrentFrame, useVideoConfig } from "remotion";
import { Connection, DataPacket } from "../../../components/diagrams/flow";
import { DatabaseNode, NodeCard, NodeStatus, ServerNode, Spinner } from "../../../components/diagrams/nodes";
import { ServerIllustration } from "../../../components/diagrams/illustrations";
import { Txt } from "../../../components/typography/Txt";
import { CodeDoc, FileChip, flight } from "../../../components/web/documents";
import { ApiIllustration, Label, RenderBadge } from "../../../components/web/parts";
import { PRODUCTS, priceText } from "../../../components/web/products";
import { useTheme } from "../../../config/ThemeContext";
import { easings, Point, progress, settle } from "../../../lib/animation";
import { between, Box, Key, track, trackBox } from "../../../lib/keyframes";
import { BROWSER, SERVER_ROW, SSR_ROW } from "../geometry";
import type { Events } from "../timeline";

const hide = (b: Box, dy = 0): Box => ({ ...b, y: b.y + dy, o: 0 });
const center = (b: Box) => ({ x: b.x + b.w / 2, y: b.y + b.h / 2, width: b.w, height: b.h });
const Layer: React.FC<{ o: number; children: React.ReactNode }> = ({ o, children }) =>
  o <= 0.001 ? null : <AbsoluteFill style={{ opacity: o }}>{children}</AbsoluteFill>;
const path = (...p: [number, number][]): Point[] => p.map(([x, y]) => ({ x, y }));

export const serverKeys = (e: Events): Key<Box>[] => [
  { at: e.csr.serverIn, to: SERVER_ROW.server, duration: 20 },
  { at: e.ssr.move, to: SSR_ROW.server, duration: 30 },
  { at: e.hydration.start, to: hide(SSR_ROW.server, 24), duration: 20 },
];
export const apiKeys = (e: Events): Key<Box>[] => [
  { at: e.csr.execute, to: SERVER_ROW.api, duration: 20 },
  { at: e.ssr.move, to: SSR_ROW.api, duration: 30 },
  { at: e.hydration.start, to: hide(SSR_ROW.api, 24), duration: 20 },
];
export const dbKeys = (e: Events): Key<Box>[] => [
  { at: e.csr.apiRequest, to: SERVER_ROW.db, duration: 20 },
  { at: e.ssr.move, to: SSR_ROW.db, duration: 30 },
  { at: e.hydration.start, to: hide(SSR_ROW.db, 24), duration: 20 },
];

const SHELL = ["<body>", '  <div id="app"></div>', '  <script src="app.js">', "</body>"];
const JSON_ROWS = PRODUCTS.map((p, i) => `${i === 0 ? "[" : " "}{"name":"${p.name}","price":${p.price}}${i === PRODUCTS.length - 1 ? "]" : ","}`);
const HTML_ROWS = PRODUCTS.map((p) => `<h3>${p.name}</h3><p>${priceText(p)}</p>`);

/* The gaps the arrows cross, and the rows they land in. */
const csrTop = BROWSER.csr.y;
const csrBottom = BROWSER.csr.y + BROWSER.csr.h;
const rowTop = SERVER_ROW.server.y;
const ssrBottom = BROWSER.ssr.y + BROWSER.ssr.h;
const ssrRow = SSR_ROW.server.y;
const ssrGap = (ssrBottom + ssrRow) / 2;
/** Centre of the badge once it docks in the server's header. */
const dockY = ssrRow + 39;

/**
 * The network side of the story: Browser above, Server, Backend API and Database below. The same
 * components stay for CSR and SSR; for SSR the server grows into the place where the page is built.
 */
export const Architecture: React.FC<{ e: Events }> = ({ e }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const theme = useTheme();
  const c = theme.colors;
  if (frame < e.csr.start || frame >= e.performance.start + 4) {
    return null;
  }
  const { csr, ssr } = e;
  const server = trackBox(frame, hide(SERVER_ROW.server, 40), serverKeys(e));
  const api = trackBox(frame, hide(SERVER_ROW.api, 40), apiKeys(e));
  const db = trackBox(frame, hide(SERVER_ROW.db, 40), dbKeys(e));
  const isSsr = frame >= ssr.move;
  const workspace = progress(frame, ssr.move + 14, 18);
  // Attention: the server row steps back while the data is turned into UI.
  const rowDim = track(frame, 1, [
    { at: csr.json + 14, to: 0.08 },
    { at: csr.done, to: 0.45 },
    { at: ssr.move, to: 1 },
  ]);

  const serverStatus: NodeStatus = !isSsr
    ? frame >= csr.js + 24 ? "success" : frame >= csr.request + 28 ? "loading" : "idle"
    : frame >= ssr.send ? "success" : frame >= ssr.request + 24 ? "loading" : "active";
  const apiStatus: NodeStatus = !isSsr
    ? frame >= csr.json ? "success" : frame >= csr.apiRequest + 26 ? "loading" : "idle"
    : frame >= ssr.render ? "success" : frame >= ssr.query ? "loading" : "idle";
  const dbStatus: NodeStatus = !isSsr
    ? frame >= csr.rows ? "success" : frame >= csr.query + 14 ? "loading" : "idle"
    : frame >= ssr.rows ? "success" : frame >= ssr.query + 16 ? "loading" : "idle";

  // The "who builds the page" token: on the browser for CSR, then it moves to the server.
  const move = progress(frame, ssr.move, 34, easings.inOut);
  // It docks in the server's header.
  const badge = { x: 782 + (482 - 782) * move, y: csrTop + 4 + (dockY - csrTop - 4) * move };
  const badgeShow = between(frame, csr.javascript, e.hydration.start, 16, 12);
  const building = (frame >= csr.execute && frame < csr.done) || (frame >= ssr.render && frame < ssr.send);

  const chip = (at: number, label: string, dockX: number) => {
    const f = flight(frame, at, 26, { x: 222, y: rowTop + 10 }, { x: dockX, y: csrBottom + 50 });
    const running = label === "JS" && frame >= csr.execute && frame < csr.done;
    return frame < at ? null : (
      <FileChip x={f.x} y={f.y} label={label} accent={label === "JS" ? "amber" : "blue"} scale={running ? 1 + 0.06 * Math.sin(frame / 4) : 1} opacity={progress(frame, at, 8)} />
    );
  };

  const html = flight(frame, ssr.send, ssr.visible - ssr.send - 4, { x: 367, y: ssrRow + 220 }, { x: 512, y: BROWSER.ssr.y + 224 });

  return (
    <AbsoluteFill>
      {/* ── CSR: request, files, API call, JSON ── */}
      <Layer o={between(frame, csr.request - 8, csr.shell + 20)}>
        <Connection points={path([190, csrBottom + 6], [190, rowTop - 6])} start={csr.request} duration={24} accent="blue" dashed width={7} />
        <Connection points={path([292, rowTop - 6], [292, csrBottom + 6])} start={csr.html - 6} duration={24} accent="emerald" dashed width={7} />
        <DataPacket points={path([190, csrBottom + 36], [190, rowTop - 34])} start={csr.request} duration={30} kind="request" label="GET /" width={150} height={56} />
        <Label x={470} y={rowTop + 110} text="Request ↓" accent="blue" size={32} opacity={between(frame, csr.request, csr.html)} />
        <Label x={482} y={rowTop + 110} text="Response ↑" size={32} opacity={between(frame, csr.html, csr.shell)} />
      </Layer>
      <Layer o={between(frame, csr.html - 2, csr.apiRequest - 12)}>
        {chip(csr.html, "HTML", 450)}
        {chip(csr.css, "CSS", 570)}
        {chip(csr.js, "JS", 690)}
      </Layer>
      <Layer o={between(frame, csr.apiRequest - 6, csr.json + 14)}>
        <Connection points={path([520, csrBottom + 6], [520, rowTop - 6])} start={csr.apiRequest} duration={24} accent="blue" dashed width={7} />
        <Connection points={path([666, rowTop + 72], [718, rowTop + 72])} start={csr.query} duration={10} accent="blue" width={6} />
        <Connection points={path([718, rowTop + 146], [666, rowTop + 146])} start={csr.rows} duration={10} accent="emerald" width={6} />
        <DataPacket points={path([666, rowTop + 72], [718, rowTop + 72])} start={csr.query} duration={18} kind="token" accent="blue" width={30} height={30} />
        <DataPacket points={path([718, rowTop + 146], [666, rowTop + 146])} start={csr.rows} duration={16} kind="token" accent="emerald" width={30} height={30} />
      </Layer>
      <Layer o={between(frame, csr.json - 6, csr.done)}>
        <Connection points={path([634, csrBottom + 64], [634, csrBottom + 6])} start={csr.json} duration={22} accent="emerald" dashed width={7} />
      </Layer>

      {/* ── SSR: request, data query, HTML response ── */}
      <Layer o={between(frame, ssr.request - 6, ssr.visible + 6)}>
        <Connection points={path([230, ssrBottom + 6], [230, ssrRow - 6])} start={ssr.request} duration={20} accent="blue" dashed width={7} />
        <Connection points={path([668, ssrRow + 64], [704, ssrRow + 64])} start={ssr.query} duration={10} accent="blue" width={6} />
      </Layer>
      <Layer o={between(frame, ssr.define, ssr.visible + 6)}>
        <Connection points={path([366, ssrRow - 6], [366, ssrBottom + 6])} start={ssr.define} duration={22} accent="emerald" dashed width={7} />
        <Label x={640} y={ssrGap} text="HTML with content" size={32} opacity={between(frame, ssr.define + 8, ssr.send - 4)} />
      </Layer>

      {/* ── persistent components ── */}
      <AbsoluteFill style={{ opacity: rowDim }}>
        <Layer o={server.o * (1 - workspace)}>
          <ServerNode {...center(server)} label="Server" accent="emerald" status={serverStatus} />
        </Layer>
        <Layer o={api.o}>
          <NodeCard {...center(api)} illustration={ApiIllustration} defaultLabel="Backend API" defaultAccent="emerald" status={apiStatus} />
        </Layer>
        <Layer o={db.o}>
          <DatabaseNode {...center(db)} label="Database" accent="emerald" status={dbStatus} />
        </Layer>
      </AbsoluteFill>

      {/* SSR server workspace: data comes in, HTML is written here. */}
      <Layer o={server.o * workspace}>
        <div style={{ position: "absolute", left: server.x, top: server.y, width: server.w, height: server.h, boxSizing: "border-box", borderRadius: 32, background: c.surface, border: `4px solid ${serverStatus === "success" ? c.success : c.emerald}`, boxShadow: `0 18px 44px rgba(${c.shadow},0.12)` }}>
          <div style={{ display: "flex", alignItems: "center", gap: 14, padding: "10px 24px" }}>
            <ServerIllustration size={56} accent="emerald" active frame={frame} />
            <Txt size={38} weight={800}>
              Server
            </Txt>
          </div>
        </div>
        <CodeDoc x={96} y={ssrRow + 82} width={server.w - 48} title="Product data" accent="blue" opacity={between(frame, ssr.rows + 12, ssr.render + 4)}
          lines={[{ text: "name        price", mark: "accent" }, ...PRODUCTS.map((p) => ({ text: `${p.name.padEnd(12)}${p.price}` })), { text: "" }]} />
        <CodeDoc x={96} y={ssrRow + 82} width={server.w - 48} title="HTML, with content" accent="emerald" opacity={between(frame, ssr.render, undefined)}
          lines={[
            { text: "<body>", show: progress(frame, ssr.render + 4, 8) },
            ...HTML_ROWS.map((text, i) => ({ text, mark: "accent" as const, show: progress(frame, ssr.render + 14 + i * 14, 10) })),
            { text: "</body>", show: progress(frame, ssr.render + 58, 8) },
          ]} />
      </Layer>

      {/* ── travelling things above the components ── */}
      <DataPacket points={path([520, csrBottom + 36], [520, rowTop - 34])} start={csr.apiRequest} duration={30} kind="request" label="GET /products" width={296} height={56} />
      <DataPacket points={path([634, rowTop - 34], [634, csrBottom + 36])} start={csr.json} duration={22} kind="response" accent="emerald" label="JSON" width={140} height={56} />
      <DataPacket points={path([230, ssrBottom + 30], [230, ssrRow - 30])} start={ssr.request} duration={24} kind="request" label="GET /products" width={280} height={52} />
      <DataPacket points={path([668, ssrRow + 64], [790, ssrRow + 64])} start={ssr.query} duration={18} kind="token" accent="blue" width={34} height={34} />
      <DataPacket points={path([821, ssrRow + 112], [821, ssrRow + 256])} start={ssr.query + 12} duration={14} kind="token" accent="blue" width={34} height={34} />
      <DataPacket points={path([821, ssrRow + 256], [821, ssrRow + 64], [630, ssrRow + 112])} start={ssr.rows} duration={22} kind="response" accent="blue" label="data" width={118} height={50} />

      <Label x={512} y={csrTop + 250} text="Opening an online shop" accent="ink" size={36} opacity={between(frame, csr.visit + 10, csr.request + 20)} />
      {/* SSR definition: name the place where the page will be built, before the steps start. */}
      <Label x={367} y={ssrRow + 216} text="The page is built here" size={34} opacity={between(frame, ssr.define + 10, ssr.query)} />

      {/* CSR: what the first HTML contains (nothing about products). */}
      <CodeDoc x={192} y={csrTop + 116} width={640} title="Initial HTML" accent="blue" fontSize={30} lineHeight={44} opacity={between(frame, csr.shell, csr.execute + 6)}
        lines={SHELL.map((text, i) => ({ text, mark: i === 1 && frame >= csr.shell + 36 ? "warn" : undefined }))} />
      <Label x={512} y={csrTop + 438} text="No product data yet" accent="amber" size={34} opacity={between(frame, csr.shell + 36, csr.execute)} />

      {/* CSR definition: JavaScript in the browser produces the content. */}
      <Layer o={between(frame, csr.javascript, csr.visit)}>
        <FileChip x={512} y={csrTop + 176} label="JS" accent="amber" scale={1.5} />
        <Label x={512} y={csrTop + 270} text="JavaScript builds the content" accent="amber" size={34} />
        {[0, 1, 2].map((i) => (
          <div key={i} style={{ position: "absolute", left: 190 + i * 222, top: csrTop + 316, width: 200, height: 130, borderRadius: 18, border: `4px dashed ${c.emerald}`, background: c.emeraldTint, opacity: progress(frame, csr.builds + i * 8, 14), translate: `0px ${(1 - settle(frame, fps, csr.builds + i * 8, 18)) * -34}px` }} />
        ))}
      </Layer>

      {/* CSR: JavaScript is running, the page has no products until data arrives. */}
      <Layer o={between(frame, csr.execute + 6, csr.json + 20)}>
        <div style={{ position: "absolute", left: 512 - 220, top: csrTop + 92, width: 440, height: 68, borderRadius: 34, background: c.amberTint, display: "flex", alignItems: "center", justifyContent: "center", gap: 16 }}>
          <Spinner size={36} color={c.amber} stroke={6} />
          <Txt size={32} weight={700} tone="amber">
            Running JavaScript
          </Txt>
        </div>
      </Layer>

      {/* CSR: the JSON data, row by row turned into cards by JavaScript. */}
      <CodeDoc x={192} y={csrBottom + 60} width={640} title="JSON response (data only)" accent="emerald" opacity={between(frame, csr.json + 20, csr.done)}
        lines={JSON_ROWS.map((text, i) => ({ text, mark: frame >= csr.cardFrames + i * 6 ? ("accent" as const) : undefined, show: progress(frame, csr.json + 24 + i * 6, 10) }))} />

      <Label x={512} y={csrBottom + 90} text="Built in the Browser" size={40} solid opacity={between(frame, csr.done + 8, ssr.question)} />
      <Label x={512} y={csrBottom + 90} text="Same website, with SSR?" size={36} accent="amber" opacity={between(frame, ssr.question + 4, ssr.move + 4)} />

      <RenderBadge x={badge.x} y={badge.y} scale={1 - 0.18 * move} text={move < 0.5 ? "JS builds the UI" : "Server builds HTML"} opacity={badgeShow} active={building} />

      {/* SSR: the rendered HTML (with the products inside) travels to the browser. */}
      {html.visible ? (
        <AbsoluteFill style={{ transformOrigin: `${html.x}px ${html.y}px`, scale: String(1 - 0.25 * html.t), translate: `${html.x - 367}px ${html.y - ssrRow - 220}px`, opacity: 1 - progress(frame, ssr.visible - 6, 8, easings.exit) }}>
          <CodeDoc x={96} y={ssrRow + 82} width={542} title="200 OK · HTML" accent="emerald" opacity={progress(frame, ssr.send - 4, 6)}
            lines={[{ text: "<body>" }, ...HTML_ROWS.map((text) => ({ text, mark: "accent" as const })), { text: "</body>" }]} />
        </AbsoluteFill>
      ) : null}
      <Label x={512} y={ssrGap} text="Content visible" size={36} solid opacity={between(frame, ssr.visible + 6, ssr.beforeJs)} />
      <Label x={512} y={ssrGap} text="Visible before JavaScript runs" size={36} opacity={between(frame, ssr.beforeJs + 4, e.hydration.start)} />

    </AbsoluteFill>
  );
};

