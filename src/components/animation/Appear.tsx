import React from "react";
import { useCurrentFrame, useVideoConfig } from "remotion";
import { Direction, directionVector, easings, progress, settle } from "../../lib/animation";

export type AppearProps = {
  children: React.ReactNode;
  /** Frame (inside the current Sequence) where the entrance starts. */
  delay?: number;
  duration?: number;
  /** Direction the element travels FROM. */
  from?: Direction;
  distance?: number;
  /** Start scale. 1 disables scaling. */
  scaleFrom?: number;
  /** Frame where the exit starts. Omit for no exit. */
  exitAt?: number;
  exitDuration?: number;
  exitTo?: Direction;
  style?: React.CSSProperties;
};

/**
 * Entrance (fade + slide + scale) and optional exit for any element.
 * One component covers the Fade, Slide and Scale helpers; every value is frame-driven.
 */
export const Appear: React.FC<AppearProps> = ({
  children,
  delay = 0,
  duration = 22,
  from = "up",
  distance = 48,
  scaleFrom = 1,
  exitAt,
  exitDuration = 14,
  exitTo = "none",
  style,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const enter = settle(frame, fps, delay, duration);
  const fade = progress(frame, delay, Math.min(duration, 14), easings.smooth);
  const out = exitAt === undefined ? 0 : progress(frame, exitAt, exitDuration, easings.exit);
  const v = directionVector(from);
  const ev = directionVector(exitTo);
  const x = v.x * distance * (1 - enter) - ev.x * distance * out;
  const y = v.y * distance * (1 - enter) - ev.y * distance * out;
  const scale = scaleFrom + (1 - scaleFrom) * enter;

  return (
    <div
      style={{
        opacity: fade * (1 - out),
        translate: `${x}px ${y}px`,
        scale,
        ...style,
      }}
    >
      {children}
    </div>
  );
};
