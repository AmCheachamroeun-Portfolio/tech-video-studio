import React from "react";
import { AbsoluteFill, useCurrentFrame } from "remotion";
import { Txt } from "../../../components/typography/Txt";
import { Label } from "../../../components/web/parts";
import { useTheme } from "../../../config/ThemeContext";
import { easings, progress } from "../../../lib/animation";
import { between } from "../../../lib/keyframes";
import { COLUMN_CENTERS, TITLE_TOP } from "../geometry";
import type { Events } from "../timeline";

const column = (cx: number): React.CSSProperties => ({ position: "absolute", left: cx - 213, width: 426 });

/** Two windows that look identical, and the question of how each one was built. */
export const Hook: React.FC<{ e: Events }> = ({ e }) => {
  const frame = useCurrentFrame();
  const c = useTheme().colors;
  const out = 1 - progress(frame, e.csr.start - 6, 12, easings.exit);
  if (out <= 0.001) {
    return null;
  }
  const names: [number, number, string, string][] = [
    [COLUMN_CENTERS[0], e.hook.csrName, "CSR", "Client-Side Rendering"],
    [COLUMN_CENTERS[1], e.hook.ssrName, "SSR", "Server-Side Rendering"],
  ];
  const q = between(frame, e.hook.question, undefined);
  return (
    <AbsoluteFill style={{ opacity: out }}>
      {names.map(([cx, at, short, full]) => {
        const show = progress(frame, at, 16);
        const big = progress(frame, e.hook.shortNames + (short === "SSR" ? 8 : 0), 16);
        return (
          <React.Fragment key={short}>
            <div style={{ ...column(cx), top: TITLE_TOP + 8, opacity: big, translate: `0px ${(1 - big) * 14}px` }}>
              <Txt size={84} weight={800} align="center" tone={short === "CSR" ? "blue" : "emerald"}>
                {short}
              </Txt>
            </div>
            <div style={{ ...column(cx), top: 372, opacity: show, translate: `0px ${(1 - show) * 14}px` }}>
              <Txt size={37} weight={700} align="center">
                {full}
              </Txt>
            </div>
          </React.Fragment>
        );
      })}
      <div style={{ position: "absolute", left: 512 - 52, top: 650, width: 104, height: 104, borderRadius: 52, background: c.amber, display: "flex", alignItems: "center", justifyContent: "center", opacity: q, scale: String(0.8 + 0.2 * q), boxShadow: `0 16px 34px rgba(${c.shadow},0.22)` }}>
        <Txt size={68} weight={800} tone="surface">
          ?
        </Txt>
      </div>
      <Label x={662} y={1030} text="Same shop. Same products." size={36} />
      <Label x={662} y={1112} text="Built differently?" size={36} accent="amber" opacity={q} />
      <Label x={662} y={1194} text="When to use which?" size={36} accent="amber" opacity={progress(frame, e.hook.whenQuestion, 16)} />
    </AbsoluteFill>
  );
};
