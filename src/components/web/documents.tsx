import React from "react";
import { useTheme } from "../../config/ThemeContext";
import { easings, progress } from "../../lib/animation";
import type { AccentName } from "../../types/theme";
import { useAccent } from "../diagrams/illustrations";

export type DocLine = {
  text: string;
  /** Tinted line: the part the narration is about. */
  mark?: "accent" | "warn";
  /** Visibility 0 → 1 (progressive writing). Default 1. */
  show?: number;
};

export const DOC_HEADER = 52;
export const docHeight = (lines: number, lineHeight: number) => DOC_HEADER + 24 + lines * lineHeight;

/** A titled code document: initial HTML, rendered HTML or JSON data. Size it from `docHeight`. */
export const CodeDoc: React.FC<{
  x: number;
  y: number;
  width: number;
  title: string;
  lines: readonly DocLine[];
  accent?: AccentName;
  fontSize?: number;
  lineHeight?: number;
  opacity?: number;
}> = ({ x, y, width, title, lines, accent = "blue", fontSize = 28, lineHeight = 40, opacity = 1 }) => {
  const theme = useTheme();
  const c = theme.colors;
  const a = useAccent(accent);
  if (opacity <= 0.001) {
    return null;
  }
  return (
    <div style={{ position: "absolute", left: x, top: y, width, height: docHeight(lines.length, lineHeight), opacity, boxSizing: "border-box", borderRadius: 20, background: c.surface, border: `3px solid ${a.solid}`, boxShadow: `0 16px 36px rgba(${c.shadow},0.12)` }}>
      <div style={{ height: DOC_HEADER, display: "flex", alignItems: "center", padding: "0 20px", background: a.tint, borderRadius: "17px 17px 0 0", fontFamily: theme.fonts.latin, fontSize: 28, fontWeight: 800, color: c.ink, whiteSpace: "nowrap" }}>
        {title}
      </div>
      <div style={{ padding: "10px 12px" }}>
        {lines.map((line, i) => (
          <div
            key={i}
            style={{
              height: lineHeight,
              lineHeight: `${lineHeight}px`,
              padding: "0 8px",
              borderRadius: 8,
              fontFamily: theme.fonts.mono,
              fontSize,
              fontWeight: 500,
              whiteSpace: "pre",
              color: c.ink,
              opacity: line.show ?? 1,
              background: line.mark === "warn" ? c.amberTint : line.mark === "accent" ? a.tint : "transparent",
            }}
          >
            {line.text}
          </div>
        ))}
      </div>
    </div>
  );
};

/** Small file icon with its type (HTML, CSS, JS): what travels over the network. */
export const FileChip: React.FC<{ x: number; y: number; label: string; accent?: AccentName; scale?: number; opacity?: number }> = ({ x, y, label, accent = "blue", scale = 1, opacity = 1 }) => {
  const theme = useTheme();
  const c = theme.colors;
  const a = useAccent(accent);
  if (opacity <= 0.001) {
    return null;
  }
  return (
    <div style={{ position: "absolute", left: x - 55, top: y - 33, width: 110, height: 66, scale: String(scale), opacity, boxSizing: "border-box", borderRadius: 14, background: c.surface, border: `3px solid ${a.solid}`, boxShadow: `0 10px 22px rgba(${c.shadow},0.14)`, display: "flex", alignItems: "center", justifyContent: "center", fontFamily: theme.fonts.mono, fontSize: 30, fontWeight: 700, color: c.ink }}>
      {label}
    </div>
  );
};

/** Position of something travelling in a straight line from `a` to `b`, with its visibility. */
export const flight = (frame: number, at: number, travel: number, a: { x: number; y: number }, b: { x: number; y: number }) => {
  const t = progress(frame, at, travel, easings.inOut);
  return {
    t,
    x: a.x + (b.x - a.x) * t,
    y: a.y + (b.y - a.y) * t,
    visible: frame >= at - 6 && frame < at + travel + 10,
    opacity: progress(frame, at - 6, 8) * (1 - progress(frame, at + travel + 2, 8, easings.exit)),
  };
};
