import React from "react";
import { AbsoluteFill, useRemotionEnvironment, useVideoConfig } from "remotion";
import { getFormat } from "../../config/formats";
import { Rect, STAGE } from "../../lib/layout";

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

const ZONES: { rect: Rect; label: string; color: string }[] = [
  { rect: STAGE.headline, label: "headline", color: "217,119,6" },
  { rect: STAGE.stage, label: "stage", color: "7,135,109" },
  { rect: STAGE.presenter, label: "presenter", color: "47,122,158" },
  { rect: STAGE.caption, label: "captions", color: "207,75,63" },
];

/**
 * Development-only guides: the platform-safe rectangle plus the headline / stage / presenter /
 * caption bands. Visible in Studio only (`showSafeArea`), never in renders.
 */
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
          border: "3px dashed rgba(207,75,63,0.75)",
        }}
      />
      {ZONES.map((z) => (
        <div
          key={z.label}
          style={{
            position: "absolute",
            left: z.rect.x,
            top: z.rect.y,
            width: z.rect.width,
            height: z.rect.height,
            border: `2px dashed rgba(${z.color},0.55)`,
            background: `rgba(${z.color},0.04)`,
            fontFamily: "monospace",
            fontSize: 22,
            color: `rgba(${z.color},0.95)`,
            padding: 6,
          }}
        >
          {z.label}
        </div>
      ))}
    </AbsoluteFill>
  );
};
