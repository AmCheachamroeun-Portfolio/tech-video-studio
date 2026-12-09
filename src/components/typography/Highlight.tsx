import React from "react";
import { useCurrentFrame } from "remotion";
import { useTheme } from "../../config/ThemeContext";
import { easings, progress } from "../../lib/animation";
import type { AccentName } from "../../types/theme";
import { useAccent } from "../diagrams/illustrations";

export type HighlightProps = {
  children: React.ReactNode;
  delay?: number;
  duration?: number;
  accent?: AccentName;
  /** "marker" paints a tinted band behind the text; "underline" draws a line below it. */
  variant?: "marker" | "underline";
  /** Also colours the text itself with the accent. */
  colorText?: boolean;
};

/** Inline technical-keyword highlight that draws itself on. */
export const Highlight: React.FC<HighlightProps> = ({
  children,
  delay = 0,
  duration = 16,
  accent = "orange",
  variant = "marker",
  colorText = false,
}) => {
  const frame = useCurrentFrame();
  const theme = useTheme();
  const a = useAccent(accent);
  const p = progress(frame, delay, duration, easings.smooth);
  return (
    <span style={{ position: "relative", display: "inline-block", isolation: "isolate", padding: "0 0.16em" }}>
      <span
        style={{
          position: "absolute",
          left: 0,
          right: 0,
          zIndex: -1,
          transformOrigin: "left center",
          scale: `${p} 1`,
          ...(variant === "marker"
            ? { top: "10%", bottom: "6%", borderRadius: "0.22em", background: a.tint }
            : { bottom: "2%", height: "0.1em", borderRadius: 99, background: a.solid }),
        }}
      />
      <span style={{ color: colorText ? a.solid : theme.colors.ink }}>{children}</span>
    </span>
  );
};
