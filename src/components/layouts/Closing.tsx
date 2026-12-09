import React from "react";
import { useCurrentFrame } from "remotion";
import { useTheme } from "../../config/ThemeContext";
import { easings, progress } from "../../lib/animation";
import type { AccentName } from "../../types/theme";
import type { ResolvedScene } from "../../types/video";
import { Appear } from "../animation/Appear";
import { useAccent } from "../diagrams/illustrations";
import { CheckIcon } from "../diagrams/illustrations";
import { AnimatedText } from "../typography/AnimatedText";
import { Txt } from "../typography/Txt";
import { useSafeArea } from "./SafeArea";

export type TakeawayProps = {
  label?: string;
  text: string;
  accent?: AccentName;
  delay?: number;
  keywords?: string[];
};

/** Single important idea on a card with an accent bar. */
export const Takeaway: React.FC<TakeawayProps> = ({ label = "Key takeaway", text, accent = "orange", delay = 0, keywords }) => {
  const theme = useTheme();
  const a = useAccent(accent);
  return (
    <Appear delay={delay} from="up" distance={40}>
      <div
        style={{
          width: 900,
          borderRadius: 44,
          background: theme.colors.surface,
          border: `4px solid ${theme.colors.line}`,
          padding: "52px 56px 56px",
          boxShadow: "0 20px 48px rgba(27,31,36,0.09)",
          display: "flex",
          flexDirection: "column",
          gap: 26,
          position: "relative",
          overflow: "hidden",
        }}
      >
        <div style={{ position: "absolute", left: 0, top: 0, bottom: 0, width: 18, background: a.solid }} />
        <div style={{ alignSelf: "flex-start", background: a.tint, borderRadius: 999, padding: "8px 28px" }}>
          <Txt size={36} weight={700} color={a.solid}>
            {label}
          </Txt>
        </div>
        <AnimatedText text={text} size={68} weight={800} delay={delay + 10} gap={3} lineHeight={1.2} keywords={keywords} keywordTone={accent === "ink" ? "blue" : accent} />
      </div>
    </Appear>
  );
};

export type SummaryListProps = {
  title?: string;
  items: string[];
  accent?: AccentName;
  delay?: number;
  gap?: number;
};

/** Check-marked recap list. */
export const SummaryList: React.FC<SummaryListProps> = ({ title, items, accent = "teal", delay = 0, gap = 10 }) => {
  const a = useAccent(accent);
  return (
    <div style={{ width: 900, display: "flex", flexDirection: "column", gap: 24 }}>
      {title ? (
        <Appear delay={delay}>
          <Txt size={52} weight={800}>
            {title}
          </Txt>
        </Appear>
      ) : null}
      {items.map((item, i) => (
        <Appear key={item} delay={delay + 8 + i * gap} from="left" distance={40}>
          <div style={{ display: "flex", alignItems: "center", gap: 26 }}>
            <div
              style={{
                flex: "0 0 auto",
                width: 70,
                height: 70,
                borderRadius: 35,
                background: a.solid,
                color: "#FFFFFF",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
              }}
            >
              <CheckIcon size={42} />
            </div>
            <Txt size={50} weight={600}>
              {item}
            </Txt>
          </div>
        </Appear>
      ))}
    </div>
  );
};

export type ProgressIndicatorProps = {
  scenes: ResolvedScene[];
  accent?: AccentName;
};

/** Segmented progress bar, one segment per scene. Place it outside any Sequence so `frame` is global. */
export const ProgressIndicator: React.FC<ProgressIndicatorProps> = ({ scenes, accent = "blue" }) => {
  const frame = useCurrentFrame();
  const theme = useTheme();
  const a = useAccent(accent);
  const safe = useSafeArea();
  const total = scenes.reduce((s, sc) => s + sc.slotFrames, 0);
  const usable = safe.width - safe.left - safe.right;
  return (
    <div style={{ position: "absolute", top: safe.top - 70, left: safe.left, width: usable, display: "flex", gap: 10 }}>
      {scenes.map((scene) => {
        const fill = progress(frame, scene.fromFrame, scene.slotFrames, easings.linear);
        return (
          <div key={scene.id} style={{ flex: scene.slotFrames / total, height: 10, borderRadius: 5, background: theme.colors.inkTint, overflow: "hidden" }}>
            <div style={{ width: `${fill * 100}%`, height: "100%", background: a.solid, borderRadius: 5 }} />
          </div>
        );
      })}
    </div>
  );
};
