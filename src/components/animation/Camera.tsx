import React from "react";
import { useCurrentFrame } from "remotion";
import { easings, progress } from "../../lib/animation";

export type CameraPose = { scale?: number; x?: number; y?: number };

export type CameraProps = {
  children: React.ReactNode;
  from?: CameraPose;
  to: CameraPose;
  start?: number;
  duration: number;
  /** Point of the canvas the camera zooms around, in px. */
  originX?: number;
  originY?: number;
  style?: React.CSSProperties;
};

/** Camera-like push-in / pan over a group of elements. Deterministic and frame-based. */
export const Camera: React.FC<CameraProps> = ({
  children,
  from = {},
  to,
  start = 0,
  duration,
  originX = 540,
  originY = 760,
  style,
}) => {
  const frame = useCurrentFrame();
  const p = progress(frame, start, duration, easings.inOut);
  const mix = (a: number | undefined, b: number | undefined, fallback: number) =>
    (a ?? fallback) + ((b ?? fallback) - (a ?? fallback)) * p;
  return (
    <div
      style={{
        position: "absolute",
        inset: 0,
        transformOrigin: `${originX}px ${originY}px`,
        scale: mix(from.scale, to.scale, 1),
        translate: `${mix(from.x, to.x, 0)}px ${mix(from.y, to.y, 0)}px`,
        ...style,
      }}
    >
      {children}
    </div>
  );
};
