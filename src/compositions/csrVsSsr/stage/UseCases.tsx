import React from "react";
import { AbsoluteFill, useCurrentFrame } from "remotion";
import { Cursor, Label } from "../../../components/web/parts";
import { MiniApp, MiniAppKind } from "../../../components/web/miniApps";
import { useTheme } from "../../../config/ThemeContext";
import { easings, progress } from "../../../lib/animation";
import { between, Box, trackBox } from "../../../lib/keyframes";
import { BROWSER, MINI } from "../geometry";
import type { Events } from "../timeline";
import { pageArea } from "./Browsers";
import { PRODUCT_BUTTON, PRODUCT_DESIGN } from "./ProductPage";

/** Where the Add to Cart button of the combined page is on the canvas. */
export const productButtonOnCanvas = () => {
  const area = pageArea(BROWSER.combine);
  const scale = Math.min(area.width / PRODUCT_DESIGN.width, area.height / PRODUCT_DESIGN.height);
  return {
    x: area.x + (area.width - PRODUCT_DESIGN.width * scale) / 2 + PRODUCT_BUTTON.x * scale,
    y: area.y + (area.height - PRODUCT_DESIGN.height * scale) / 2 + PRODUCT_BUTTON.y * scale,
  };
};

export const UseCases: React.FC<{ e: Events }> = ({ e }) => {
  const frame = useCurrentFrame();
  const c = useTheme().colors;
  const u = e.uses;
  if (frame < u.start || frame >= e.takeaway.start) {
    return null;
  }
  const gone = 1 - progress(frame, e.combine.start, 14, easings.exit);
  const appear = (at: number, b: Box): Box => {
    const t = progress(frame, at, 18);
    return { ...b, y: b.y + (1 - t) * 24, o: t * gone };
  };
  // The CSR examples move up into a row when the SSR examples arrive.
  const csr = (kind: MiniAppKind, at: number, big: Box, row: number) => (
    <MiniApp kind={kind} box={appear(at, trackBox(frame, big, [{ at: u.ssrStart, to: MINI.csrRow[row], duration: 24 }]))} tone={frame >= u.csrFit ? c.blue : undefined} />
  );
  const ssr = (kind: MiniAppKind, at: number, b: Box) => <MiniApp kind={kind} box={appear(at, b)} tone={frame >= u.ssrFit ? c.emerald : undefined} />;
  const cursor = progress(frame, e.combine.add - 22, 22, easings.inOut);
  const button = productButtonOnCanvas();

  return (
    <AbsoluteFill>
      <Label x={512} y={720} text="CSR or SSR?" size={60} accent="amber" opacity={between(frame, u.start + 10, u.dashboard - 6)} />
      {csr("dashboard", u.dashboard, MINI.dashboard, 0)}
      {csr("internal", u.internal, MINI.internal, 1)}
      {csr("tasks", u.tasks, MINI.tasks, 2)}
      {ssr("shop", u.shop, MINI.shop)}
      {ssr("news", u.news, MINI.news)}
      {ssr("content", u.pages, MINI.pages)}
      <Label x={512} y={1136} text="Good fit: CSR" accent="blue" size={36} solid opacity={between(frame, u.csrFit, u.ssrStart)} />
      <Label x={512} y={418} text="Good fit: CSR" accent="blue" size={36} solid opacity={between(frame, u.ssrStart + 16, e.combine.start)} />
      <Label x={512} y={720} text="Good fit: SSR" size={36} solid opacity={between(frame, u.ssrFit, e.combine.start)} />

      <Label x={402} y={396} text="Next.js" accent="ink" size={36} opacity={between(frame, e.combine.frameworks, undefined)} />
      <Label x={622} y={396} text="Nuxt" accent="ink" size={36} opacity={between(frame, e.combine.frameworks + 8, undefined)} />
      <Label x={662} y={1136} text="Choose per part of the app" size={36} opacity={between(frame, e.combine.regions, undefined)} />
      <Cursor x={760 + (button.x + 90 - 760) * cursor} y={1196 + (button.y - 1196) * cursor} press={frame < e.combine.add ? 0 : progress(frame, e.combine.add, 16)} opacity={between(frame, e.combine.add - 22, e.combine.add + 40)} />
    </AbsoluteFill>
  );
};
