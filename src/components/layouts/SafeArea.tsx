import React from "react";
import { AbsoluteFill, useRemotionEnvironment, useVideoConfig } from "remotion";
import { getFormat } from "../../config/formats";

/** Hook returning the social-media safe area for the current composition size. */
export const useSafeArea = () => {
  const { width, height } = useVideoConfig();
  const format = getFormat(width, height);
  return { ...format.safeArea, captionBottom: format.captionBottom, width, height };
};

/**
 * Padded container that keeps content out of areas covered by Reels / TikTok / Shorts UI.
 * Children are centred inside the safe rectangle.
 */
export const SafeArea: React.FC<{ children: React.ReactNode; align?: "center" | "start" }> = ({
  children,
  align = "center",
}) => {
  const s = useSafeArea();
  return (
    <AbsoluteFill
      style={{
        paddingTop: s.top,
        paddingBottom: s.bottom,
        paddingLeft: s.left,
        paddingRight: s.right,
        display: "flex",
        flexDirection: "column",
        justifyContent: align === "center" ? "center" : "flex-start",
        alignItems: "center",
      }}
    >
      {children}
    </AbsoluteFill>
  );
};

/** Dashed outline of the safe area and caption zone. Visible in Studio only, never in renders. */
export const SafeAreaGuide: React.FC<{ enabled?: boolean }> = ({ enabled = false }) => {
  const env = useRemotionEnvironment();
  const s = useSafeArea();
  if (!enabled || env.isRendering) {
    return null;
  }
  return (
    <AbsoluteFill style={{ pointerEvents: "none" }}>
      <div
        style={{
          position: "absolute",
          left: s.left,
          right: s.right,
          top: s.top,
          bottom: s.bottom,
          border: "3px dashed rgba(217,63,74,0.7)",
        }}
      />
    </AbsoluteFill>
  );
};
