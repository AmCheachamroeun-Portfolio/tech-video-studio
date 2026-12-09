import React from "react";
import { useCurrentFrame } from "remotion";
import { useTheme } from "../../config/ThemeContext";
import { easings, progress } from "../../lib/animation";
import type { AccentName } from "../../types/theme";
import { Appear } from "../animation/Appear";
import { useAccent } from "../diagrams/illustrations";
import { Txt } from "../typography/Txt";

export type StepItem = { title: string; detail?: string };

export type StepListProps = {
  steps: StepItem[];
  accent?: AccentName;
  /** Frame where the first step becomes active. */
  start?: number;
  /** Frames each step stays active. */
  stepFrames?: number;
  width?: number;
};

/** Numbered step-by-step explanation. The active step is highlighted on a fixed frame schedule. */
export const StepList: React.FC<StepListProps> = ({ steps, accent = "blue", start = 0, stepFrames = 40, width = 900 }) => {
  const frame = useCurrentFrame();
  const theme = useTheme();
  const a = useAccent(accent);
  return (
    <div style={{ width, display: "flex", flexDirection: "column", gap: 26 }}>
      {steps.map((step, i) => {
        const on = progress(frame, start + i * stepFrames, 12, easings.smooth);
        const off = i === steps.length - 1 ? 0 : progress(frame, start + (i + 1) * stepFrames, 12, easings.smooth);
        const active = on * (1 - off);
        return (
          <Appear key={step.title} delay={start + i * stepFrames - 10} from="left" distance={50}>
            <div
              style={{
                display: "flex",
                alignItems: "center",
                gap: 30,
                padding: "26px 34px",
                borderRadius: 32,
                background: theme.colors.surface,
                border: `4px solid ${active > 0.5 ? a.solid : theme.colors.line}`,
                boxShadow: active > 0.5 ? "0 14px 34px rgba(27,31,36,0.10)" : "0 6px 18px rgba(27,31,36,0.04)",
                scale: 1 + 0.02 * active,
              }}
            >
              <div
                style={{
                  flex: "0 0 auto",
                  width: 84,
                  height: 84,
                  borderRadius: 42,
                  background: active > 0.5 ? a.solid : a.tint,
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                }}
              >
                <Txt size={46} weight={800} color={active > 0.5 ? theme.colors.surface : a.solid}>
                  {String(i + 1)}
                </Txt>
              </div>
              <div style={{ display: "flex", flexDirection: "column", gap: 4 }}>
                <Txt size={48} weight={700}>
                  {step.title}
                </Txt>
                {step.detail ? (
                  <Txt size={36} tone="soft" weight={500}>
                    {step.detail}
                  </Txt>
                ) : null}
              </div>
            </div>
          </Appear>
        );
      })}
    </div>
  );
};
