import React from "react";
import { AbsoluteFill, useVideoConfig } from "remotion";
import { useTheme } from "../../config/ThemeContext";

export type BackgroundProps = {
  /** Draw a faint engineering grid. Purely static, never animated. */
  grid?: boolean;
};

/** Off-white canvas with an optional hairline dot grid. */
export const Background: React.FC<BackgroundProps> = ({ grid = true }) => {
  const theme = useTheme();
  const { width, height } = useVideoConfig();
  return (
    <AbsoluteFill style={{ background: theme.colors.background }}>
      {grid ? (
        <svg width={width} height={height} style={{ position: "absolute", inset: 0 }}>
          <defs>
            <pattern id="tvs-grid" width={60} height={60} patternUnits="userSpaceOnUse">
              <circle cx={30} cy={30} r={2.2} fill={theme.colors.line} opacity={0.55} />
            </pattern>
          </defs>
          <rect width={width} height={height} fill="url(#tvs-grid)" />
        </svg>
      ) : null}
    </AbsoluteFill>
  );
};
