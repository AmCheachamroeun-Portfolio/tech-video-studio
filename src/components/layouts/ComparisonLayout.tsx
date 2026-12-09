import React from "react";
import { useCurrentFrame, useVideoConfig } from "remotion";
import { useTheme } from "../../config/ThemeContext";
import { settle } from "../../lib/animation";
import type { AccentName } from "../../types/theme";
import { Appear } from "../animation/Appear";
import { useAccent } from "../diagrams/illustrations";
import { Txt } from "../typography/Txt";

export type ComparisonSide = { title: string; subtitle?: string; accent: AccentName };
export type ComparisonRow = { label: string; left: string; right: string };

export type ComparisonLayoutProps = {
  left: ComparisonSide;
  right: ComparisonSide;
  rows: ComparisonRow[];
  delay?: number;
  /** Frames between rows. */
  rowGap?: number;
  width?: number;
};

const Side: React.FC<{ side: ComparisonSide; delay: number; width: number }> = ({ side, delay, width }) => {
  const a = useAccent(side.accent);
  return (
    <Appear delay={delay} from="up" distance={36}>
      <div
        style={{
          width,
          height: 170,
          borderRadius: 34,
          background: a.solid,
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "center",
          gap: 2,
          boxShadow: "0 16px 36px rgba(27,31,36,0.14)",
        }}
      >
        <Txt size={64} weight={800} color="#FFFFFF" align="center">
          {side.title}
        </Txt>
        {side.subtitle ? (
          <Txt size={34} weight={600} color="rgba(255,255,255,0.86)" align="center">
            {side.subtitle}
          </Txt>
        ) : null}
      </div>
    </Appear>
  );
};

const Cell: React.FC<{ text: string; accent: AccentName; width: number }> = ({ text, accent, width }) => {
  const theme = useTheme();
  const a = useAccent(accent);
  return (
    <div
      style={{
        width,
        minHeight: 104,
        borderRadius: 28,
        background: theme.colors.surface,
        border: `4px solid ${a.tint}`,
        borderBottom: `8px solid ${a.solid}`,
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        padding: "10px 18px",
        boxShadow: "0 8px 22px rgba(27,31,36,0.05)",
      }}
    >
      <Txt size={42} weight={700} align="center" lineHeight={1.25}>
        {text}
      </Txt>
    </div>
  );
};

/** Two options side by side with a VS badge and attribute rows that reveal in sequence. */
export const ComparisonLayout: React.FC<ComparisonLayoutProps> = ({
  left,
  right,
  rows,
  delay = 0,
  rowGap = 12,
  width = 900,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const theme = useTheme();
  const colWidth = (width - 40) / 2;
  const vs = settle(frame, fps, delay + 10, 16);
  return (
    <div style={{ width, position: "relative", display: "flex", flexDirection: "column", gap: 26 }}>
      <div style={{ display: "flex", gap: 40, justifyContent: "center" }}>
        <Side side={left} delay={delay} width={colWidth} />
        <Side side={right} delay={delay + 6} width={colWidth} />
      </div>
      <div
        style={{
          position: "absolute",
          left: width / 2 - 44,
          top: 170 / 2 - 44,
          width: 88,
          height: 88,
          borderRadius: 44,
          background: theme.colors.ink,
          color: theme.colors.surface,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          scale: vs,
          opacity: Math.min(1, vs * 2),
          border: `6px solid ${theme.colors.background}`,
        }}
      >
        <Txt size={34} weight={800} color={theme.colors.surface}>
          VS
        </Txt>
      </div>
      {rows.map((row, i) => (
        <Appear key={row.label} delay={delay + 26 + i * rowGap} from="up" distance={28}>
          <div style={{ display: "flex", flexDirection: "column", gap: 10, alignItems: "center" }}>
            <Txt size={36} weight={600} tone="soft" align="center">
              {row.label}
            </Txt>
            <div style={{ display: "flex", gap: 40 }}>
              <Cell text={row.left} accent={left.accent} width={colWidth} />
              <Cell text={row.right} accent={right.accent} width={colWidth} />
            </div>
          </div>
        </Appear>
      ))}
    </div>
  );
};
