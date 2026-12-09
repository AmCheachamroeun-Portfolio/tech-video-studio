import React from "react";
import { useCurrentFrame } from "remotion";
import { easings, progress } from "../../lib/animation";

export type RevealProps = {
  children: React.ReactNode;
  delay?: number;
  duration?: number;
  direction?: "left" | "right" | "up" | "down";
  style?: React.CSSProperties;
};

/** Wipe reveal using a clip-path. Good for underlines, code blocks and panels. */
export const Reveal: React.FC<RevealProps> = ({
  children,
  delay = 0,
  duration = 24,
  direction = "left",
  style,
}) => {
  const frame = useCurrentFrame();
  const p = progress(frame, delay, duration, easings.smooth);
  const rest = 100 - p * 100;
  const inset =
    direction === "left"
      ? `0 ${rest}% 0 0`
      : direction === "right"
        ? `0 0 0 ${rest}%`
        : direction === "up"
          ? `0 0 ${rest}% 0`
          : `${rest}% 0 0 0`;
  return (
    <div style={{ clipPath: `inset(${inset})`, ...style }}>{children}</div>
  );
};
