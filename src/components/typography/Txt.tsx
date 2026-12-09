import React from "react";
import { useTheme } from "../../config/ThemeContext";
import { hasKhmer } from "../../lib/text";

export type Tone = "ink" | "soft" | "blue" | "teal" | "orange" | "emerald" | "amber" | "error" | "surface";

export type TxtProps = {
  children: React.ReactNode;
  /** Font size in px. Mobile minimums: 44px for supporting text, 84px for headlines at 1080px wide. */
  size?: number;
  weight?: number;
  tone?: Tone;
  /** Raw CSS colour, overrides `tone`. */
  color?: string;
  align?: "left" | "center" | "right";
  mono?: boolean;
  /** Overrides the automatic line height. */
  lineHeight?: number;
  maxWidth?: number;
  /** Force Khmer handling for non-string children. Strings are detected automatically. */
  khmer?: boolean;
  style?: React.CSSProperties;
};

/**
 * Base text element. Detects Khmer and then:
 *  - switches to the Khmer-first font stack and sets lang="km" so Chrome shapes and breaks correctly,
 *  - raises line height so stacked vowels and subscripts are never clipped,
 *  - never applies letter spacing (it breaks Khmer clusters).
 */
export const Txt: React.FC<TxtProps> = ({
  children,
  size = 48,
  weight = 500,
  tone = "ink",
  color,
  align = "left",
  mono = false,
  lineHeight,
  maxWidth,
  khmer: khmerOverride,
  style,
}) => {
  const theme = useTheme();
  const khmer = khmerOverride ?? (typeof children === "string" && hasKhmer(children));
  const palette: Record<Tone, string> = {
    ink: theme.colors.ink,
    soft: theme.colors.inkSoft,
    blue: theme.colors.blue,
    teal: theme.colors.teal,
    orange: theme.colors.orange,
    // Text tones use the darker "ink" variants so small text keeps 4.5:1 contrast.
    emerald: theme.colors.emeraldInk,
    amber: theme.colors.amberInk,
    error: theme.colors.error,
    surface: theme.colors.surface,
  };
  return (
    <div
      lang={khmer ? "km" : undefined}
      style={{
        fontFamily: mono ? theme.fonts.mono : khmer ? theme.fonts.khmer : theme.fonts.latin,
        fontSize: size,
        fontWeight: khmer ? Math.min(weight, 700) : weight,
        lineHeight: lineHeight ?? (khmer ? 1.6 : 1.2),
        color: color ?? palette[tone],
        textAlign: align,
        maxWidth,
        letterSpacing: "normal",
        fontKerning: "normal",
        textRendering: "optimizeLegibility",
        // Never let overflow clipping cut off Khmer ascenders/descenders.
        overflow: "visible",
        ...style,
      }}
    >
      {children}
    </div>
  );
};
