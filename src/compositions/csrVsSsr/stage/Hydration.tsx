import React from "react";
import { AbsoluteFill, useCurrentFrame } from "remotion";
import { Spinner } from "../../../components/diagrams/nodes";
import { FileChip, flight } from "../../../components/web/documents";
import { Cursor, Label } from "../../../components/web/parts";
import { gridButtonCenter, gridToCanvas } from "../../../components/web/ShopPage";
import { useTheme } from "../../../config/ThemeContext";
import { easings, progress } from "../../../lib/animation";
import { between } from "../../../lib/keyframes";
import { BROWSER } from "../geometry";
import type { Events } from "../timeline";
import { pageArea } from "./Browsers";

/** Content is already visible; JavaScript arrives and attaches behaviour to the same buttons. */
export const Hydration: React.FC<{ e: Events }> = ({ e }) => {
  const frame = useCurrentFrame();
  const c = useTheme().colors;
  const h = e.hydration;
  const out = 1 - progress(frame, e.performance.start - 4, 12, easings.exit);
  if (frame < h.start || out <= 0.001) {
    return null;
  }
  const area = pageArea(BROWSER.hydration);
  const button = gridToCanvas(area, gridButtonCenter(0));
  const js = flight(frame, h.arrive, 24, { x: 700, y: 1078 }, { x: 512, y: BROWSER.hydration.y + 296 });
  const sweep = progress(frame, h.arrive + 22, 46, easings.inOut);
  const tapAt = h.tap;
  const toButton = (at: number) => progress(frame, at - 22, 22, easings.inOut);
  const tapCursor = between(frame, tapAt - 22, h.frameworks);
  const clickCursor = between(frame, h.click - 22, undefined);
  const press = (at: number) => (frame < at ? 0 : progress(frame, at, 16));
  const cursorPos = (t: number) => ({ x: 700 + (button.x + 50 - 700) * t, y: 992 + (button.y + 4 - 992) * t });

  return (
    <AbsoluteFill style={{ opacity: out }}>
      {/* The JavaScript file: downloading, then handed to the page. */}
      {frame < h.arrive + 26 ? (
        <>
          <FileChip x={js.x} y={js.y} label="JS" accent="amber" scale={1.2} opacity={between(frame, h.loading, h.arrive + 20)} />
          <AbsoluteFill style={{ opacity: between(frame, h.loading, h.arrive) }}>
            <div style={{ position: "absolute", left: 782, top: 1060 }}>
              <Spinner size={36} color={c.amber} stroke={6} />
            </div>
            <Label x={700} y={1152} text="JavaScript loading" accent="amber" size={32} />
          </AbsoluteFill>
        </>
      ) : null}
      <Label x={662} y={1036} text="Add to Cart needs JavaScript" accent="blue" size={32} opacity={between(frame, h.start + 20, h.loading)} />
      <Label x={662} y={1246} text="Not interactive yet" accent="amber" size={32} opacity={between(frame, tapAt + 4, h.frameworks)} />

      <Label x={560} y={1264} text="Next.js" accent="ink" size={34} opacity={between(frame, h.frameworks, undefined)} />
      <Label x={776} y={1264} text="Nuxt" accent="ink" size={34} opacity={between(frame, h.frameworks + 8, undefined)} />

      {/* A pass over the existing page: same cards, same buttons, now wired up. */}
      {sweep > 0 && sweep < 1 ? (
        <div style={{ position: "absolute", left: area.x + sweep * (area.width - 60), top: area.y + 70, width: 60, height: area.height - 84, borderRadius: 30, background: `linear-gradient(90deg, transparent, ${c.glow}, transparent)`, borderLeft: `3px solid ${c.emerald}`, opacity: 0.85 }} />
      ) : null}
      <Label x={662} y={1066} text="Hydration" size={52} solid opacity={between(frame, h.named, undefined)} />
      <Label x={662} y={1164} text="JS attaches to the same HTML" size={31} opacity={between(frame, h.label, undefined)} />

      <Cursor {...cursorPos(toButton(tapAt))} press={press(tapAt)} opacity={tapCursor} />
      <Cursor {...cursorPos(toButton(h.click))} press={press(h.click)} opacity={clickCursor} />
    </AbsoluteFill>
  );
};
