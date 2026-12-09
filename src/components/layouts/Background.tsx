import React from "react";
import { AbsoluteFill, useCurrentFrame, useVideoConfig } from "remotion";
import { useTheme } from "../../config/ThemeContext";
import type { BackdropStyle } from "../../types/theme";

export type BackgroundProps = {
  /** Draw the engineering pattern. Set false for a plain canvas. */
  grid?: boolean;
  /** Overrides the theme's backdrop style. */
  variant?: BackdropStyle;
  /** Square grid cell size in px. */
  cell?: number;
  /** Very slow ambient drift. Deterministic (a pure function of the frame). Set false for a still canvas. */
  motion?: boolean;
};

const DRIFT_PX_PER_FRAME = 0.1;

/**
 * Themed canvas.
 *  - "grid": fine square grid, soft ambient glow at the edges and a calm near-white centre.
 *  - "perspective": same, plus a receding floor grid under the stage.
 *  - "dots": the original V1 dotted off-white canvas.
 * Movement is a sub-pixel drift of the grid and a slow breathing of the glow, both frame-based.
 */
export const Background: React.FC<BackgroundProps> = ({ grid = true, variant, cell = 54, motion = true }) => {
  const theme = useTheme();
  const frame = useCurrentFrame();
  const { width, height, fps } = useVideoConfig();
  const style: BackdropStyle = variant ?? theme.backdrop;
  const c = theme.colors;
  const t = motion ? frame / fps : 0;
  const drift = motion ? (frame * DRIFT_PX_PER_FRAME) % cell : 0;
  const glowShift = motion ? Math.sin(t / 5) * 22 : 0;
  const glowBreath = motion ? 0.92 + 0.08 * Math.sin(t / 4) : 1;

  if (style === "dots") {
    return (
      <AbsoluteFill style={{ background: c.background }}>
        {grid ? (
          <svg width={width} height={height} style={{ position: "absolute", inset: 0 }}>
            <defs>
              <pattern id="tvs-dots" width={60} height={60} patternUnits="userSpaceOnUse">
                <circle cx={30} cy={30} r={2.2} fill={c.grid} opacity={0.55} />
              </pattern>
            </defs>
            <rect width={width} height={height} fill="url(#tvs-dots)" />
          </svg>
        ) : null}
      </AbsoluteFill>
    );
  }

  const vanishY = height * 0.5;
  const floorTop = height * 0.62;
  const floorLines = 9;
  return (
    <AbsoluteFill style={{ background: c.background }}>
      {/* Ambient light: two soft pools of mint, no hard edges. */}
      <AbsoluteFill
        style={{
          background: [
            `radial-gradient(ellipse 70% 38% at ${22 + glowShift / 40}% 6%, ${c.glow} 0%, transparent 70%)`,
            `radial-gradient(ellipse 80% 40% at ${80 - glowShift / 40}% 96%, ${c.glow} 0%, transparent 72%)`,
          ].join(", "),
          opacity: glowBreath,
        }}
      />
      {grid ? (
        <svg width={width} height={height} style={{ position: "absolute", inset: 0 }}>
          <defs>
            <pattern
              id="tvs-grid"
              width={cell}
              height={cell}
              patternUnits="userSpaceOnUse"
              patternTransform={`translate(${drift} ${drift})`}
            >
              <path d={`M ${cell} 0 L 0 0 0 ${cell}`} fill="none" stroke={c.grid} strokeWidth={1.5} />
            </pattern>
            <radialGradient id="tvs-grid-fade" cx="50%" cy="46%" r="62%">
              <stop offset="0%" stopColor="#fff" stopOpacity={0.2} />
              <stop offset="55%" stopColor="#fff" stopOpacity={0.55} />
              <stop offset="100%" stopColor="#fff" stopOpacity={1} />
            </radialGradient>
            <mask id="tvs-grid-mask">
              <rect width={width} height={height} fill="url(#tvs-grid-fade)" />
            </mask>
          </defs>
          <rect width={width} height={height} fill="url(#tvs-grid)" mask="url(#tvs-grid-mask)" />
          {style === "perspective" ? (
            <g opacity={0.55} stroke={c.grid} strokeWidth={1.5} fill="none">
              {Array.from({ length: floorLines }, (_, i) => {
                const k = (i + 1) / floorLines;
                const y = floorTop + (height - floorTop) * k * k;
                return <line key={`h${i}`} x1={0} x2={width} y1={y} y2={y} />;
              })}
              {Array.from({ length: 13 }, (_, i) => {
                const x = (i / 12) * width;
                const topX = width / 2 + (x - width / 2) * 0.18;
                return <line key={`v${i}`} x1={topX} y1={floorTop} x2={x} y2={height} />;
              })}
            </g>
          ) : null}
        </svg>
      ) : null}
      {/* Calm, near-white centre so technical content sits on the quietest part of the canvas. */}
      <AbsoluteFill
        style={{
          background: `radial-gradient(ellipse 62% 40% at 50% ${(vanishY / height) * 100 - 4}%, ${c.backgroundNear} 0%, ${c.backgroundNear}CC 45%, transparent 100%)`,
        }}
      />
    </AbsoluteFill>
  );
};
