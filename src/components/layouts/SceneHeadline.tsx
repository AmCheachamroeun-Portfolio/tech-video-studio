import React from "react";
import { AbsoluteFill, useCurrentFrame, useVideoConfig } from "remotion";
import { easings, progress } from "../../lib/animation";
import { STAGE } from "../../lib/layout";
import type { SceneComponentProps } from "../../types/video";
import { AnimatedText } from "../typography/AnimatedText";
import { Txt } from "../typography/Txt";

export type HeadlineData = {
  title: string;
  sub?: string;
  keywords?: string[];
  size?: number;
  /** Entrance start in frames. Negative values make the headline readable on the very first frame. */
  delay?: number;
  /** Keep the headline on screen to the end (the last scene). */
  hold?: boolean;
};

/**
 * A scene that is only a headline, read from `scene.data`. For storyboards whose diagram persists above
 * the scene series. Use `transitionOut: { kind: "none" }`: it fades itself, so headlines never overlap.
 */
export const SceneHeadline: React.FC<SceneComponentProps> = ({ scene }) => {
  const frame = useCurrentFrame();
  const { durationInFrames } = useVideoConfig();
  const { title, sub, keywords, size = 60, delay = 0, hold = false } = (scene.data ?? {}) as HeadlineData;
  const out = hold ? 0 : progress(frame, durationInFrames - 7, 7, easings.exit);
  return (
    <AbsoluteFill style={{ opacity: 1 - out }}>
      <div
        style={{
          position: "absolute",
          left: STAGE.headline.x,
          top: STAGE.headline.y,
          width: STAGE.headline.width,
          height: STAGE.headline.height,
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
        }}
      >
        <AnimatedText text={title} size={size} weight={800} align="center" duration={14} gap={2} delay={delay} keywords={keywords} keywordTone="emerald" lineHeight={1.2} />
        {sub ? (
          <div style={{ opacity: progress(frame, delay + 8, 14, easings.smooth) }}>
            <Txt size={36} tone="soft" weight={600} align="center">
              {sub}
            </Txt>
          </div>
        ) : null}
      </div>
    </AbsoluteFill>
  );
};
