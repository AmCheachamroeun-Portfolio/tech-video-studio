import React from "react";
import { useCurrentFrame, useVideoConfig } from "remotion";
import { useTheme } from "../../config/ThemeContext";
import { settle } from "../../lib/animation";
import type { AccentName } from "../../types/theme";
import { Txt } from "../typography/Txt";
import { useAccent } from "./illustrations";

export type ApiGateProps = {
  /** Centre on the canvas. */
  x: number;
  y: number;
  width?: number;
  height?: number;
  label?: string;
  /** 0..1: how strongly the interface is lit (traffic passing through, or the takeaway). */
  lit?: number;
  /** 0..1: an open question badge, for hooks. */
  question?: number;
};

/** The API drawn as the interface that traffic passes through. */
export const ApiGate: React.FC<ApiGateProps> = ({ x, y, width = 260, height = 84, label = "API", lit = 0, question = 0 }) => {
  const theme = useTheme();
  const on = Math.min(1, Math.max(0, lit));
  return (
    <div
      style={{
        position: "absolute",
        left: x - width / 2,
        top: y - height / 2,
        width,
        height,
        boxSizing: "border-box",
        borderRadius: 26,
        background: theme.colors.surface,
        border: `4px solid ${theme.colors.emerald}`,
        boxShadow: `0 14px 36px rgba(${theme.colors.shadow},0.10)`,
        scale: 1 + 0.06 * on,
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
      }}
    >
      <div style={{ position: "absolute", inset: -4, borderRadius: 26, background: theme.colors.emerald, opacity: on }} />
      <Txt mono size={44} weight={800} align="center" color={on > 0.5 ? theme.colors.surface : theme.colors.emeraldInk} style={{ position: "relative" }}>
        {label}
      </Txt>
      {question > 0 ? (
        <div
          style={{
            position: "absolute",
            right: -30,
            top: -30,
            width: 64,
            height: 64,
            borderRadius: 32,
            background: theme.colors.amber,
            color: theme.colors.surface,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            fontFamily: theme.fonts.latin,
            fontWeight: 800,
            fontSize: 40,
            opacity: question,
            scale: 0.6 + 0.4 * question,
          }}
        >
          ?
        </div>
      ) : null}
    </div>
  );
};

export type TagProps = {
  x: number;
  y: number;
  text: string;
  accent?: AccentName;
  /** Frame the tag appears. */
  delay?: number;
  size?: number;
};

/** Small labelled pill that names a part of a diagram ("Client", "Request"). */
export const Tag: React.FC<TagProps> = ({ x, y, text, accent = "emerald", delay = 0, size = 32 }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const theme = useTheme();
  const a = useAccent(accent);
  const enter = settle(frame, fps, delay, 16);
  return (
    <div
      style={{
        position: "absolute",
        left: x,
        top: y,
        translate: `-50% calc(-50% + ${(1 - enter) * 12}px)`,
        opacity: Math.min(1, enter * 1.5),
        padding: "6px 24px",
        borderRadius: 999,
        background: theme.colors.surface,
        border: `3px solid ${a.solid}`,
        boxShadow: `0 8px 20px rgba(${theme.colors.shadow},0.08)`,
        whiteSpace: "nowrap",
      }}
    >
      <Txt size={size} weight={700}>
        {text}
      </Txt>
    </div>
  );
};
