import React from "react";
import { useCurrentFrame, useVideoConfig } from "remotion";
import { useTheme } from "../../config/ThemeContext";
import { easings, progress, settle } from "../../lib/animation";
import type { AccentName } from "../../types/theme";
import { Appear } from "../animation/Appear";
import { Reveal } from "../animation/Reveal";
import { useAccent } from "../diagrams/illustrations";
import { AnimatedText } from "./AnimatedText";
import { Txt } from "./Txt";

export type TopicTitleProps = {
  eyebrow?: string;
  title: string;
  subtitle?: string;
  accent?: AccentName;
  delay?: number;
  titleSize?: number;
  keywords?: string[];
};

/** Opening title: small label, large headline, accent rule, optional second-language subtitle. */
export const TopicTitle: React.FC<TopicTitleProps> = ({
  eyebrow,
  title,
  subtitle,
  accent = "blue",
  delay = 0,
  titleSize = 104,
  keywords,
}) => {
  const a = useAccent(accent);
  return (
    <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 30, width: 900 }}>
      {eyebrow ? (
        <Appear delay={delay} from="down" distance={24}>
          <div style={{ background: a.tint, borderRadius: 999, padding: "10px 34px" }}>
            <Txt size={38} weight={700} color={a.solid} mono>
              {eyebrow}
            </Txt>
          </div>
        </Appear>
      ) : null}
      <AnimatedText
        text={title}
        size={titleSize}
        weight={800}
        align="center"
        lineHeight={1.1}
        delay={delay + 6}
        gap={4}
        keywords={keywords}
        keywordTone={accent === "ink" ? "blue" : accent}
      />
      <Reveal delay={delay + 22} duration={22}>
        <div style={{ width: 220, height: 10, borderRadius: 5, background: a.solid }} />
      </Reveal>
      {subtitle ? (
        <Appear delay={delay + 28} from="up" distance={24}>
          <Txt size={56} weight={600} tone="soft" align="center">
            {subtitle}
          </Txt>
        </Appear>
      ) : null}
    </div>
  );
};

export type KeywordChipsProps = {
  keywords: string[];
  delay?: number;
  gap?: number;
  size?: number;
  accents?: AccentName[];
  /** Index of the chip drawn as active (filled). */
  activeIndex?: number;
};

/** Row of technical keyword chips that appear one after another. */
export const KeywordChips: React.FC<KeywordChipsProps> = ({
  keywords,
  delay = 0,
  gap = 7,
  size = 42,
  accents = ["blue", "teal", "orange"],
  activeIndex,
}) => {
  const theme = useTheme();
  return (
    <div style={{ display: "flex", flexWrap: "wrap", justifyContent: "center", gap: 20, width: 900 }}>
      {keywords.map((k, i) => {
        const a = accents[i % accents.length];
        return (
          <KeywordChip key={k} accent={a} delay={delay + i * gap} filled={activeIndex === i} size={size} surface={theme.colors.surface}>
            {k}
          </KeywordChip>
        );
      })}
    </div>
  );
};

const KeywordChip: React.FC<{
  children: string;
  accent: AccentName;
  delay: number;
  filled: boolean;
  size: number;
  surface: string;
}> = ({ children, accent, delay, filled, size, surface }) => {
  const a = useAccent(accent);
  return (
    <Appear delay={delay} from="up" distance={20} scaleFrom={0.86}>
      <div
        style={{
          borderRadius: 999,
          padding: "12px 32px",
          background: filled ? a.solid : a.tint,
          border: `3px solid ${a.solid}`,
        }}
      >
        <Txt size={size} weight={700} mono color={filled ? surface : a.solid}>
          {children}
        </Txt>
      </div>
    </Appear>
  );
};

export type QuestionHookProps = {
  question: string;
  hint?: string;
  accent?: AccentName;
  delay?: number;
};

/** Opening question with a large mark. */
export const QuestionHook: React.FC<QuestionHookProps> = ({ question, hint, accent = "orange", delay = 0 }) => {
  const a = useAccent(accent);
  return (
    <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 36, width: 900 }}>
      <Appear delay={delay} scaleFrom={0.5} from="none">
        <div
          style={{
            width: 160,
            height: 160,
            borderRadius: 80,
            background: a.tint,
            border: `6px solid ${a.solid}`,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          <Txt size={110} weight={800} color={a.solid}>
            ?
          </Txt>
        </div>
      </Appear>
      <AnimatedText text={question} size={88} weight={800} align="center" delay={delay + 10} gap={4} lineHeight={1.15} />
      {hint ? (
        <Appear delay={delay + 30}>
          <Txt size={46} tone="soft" align="center">
            {hint}
          </Txt>
        </Appear>
      ) : null}
    </div>
  );
};

export type ConceptDefinitionProps = {
  term: string;
  definition: string;
  accent?: AccentName;
  delay?: number;
  keywords?: string[];
};

/** Term plus a one-sentence definition on a card. */
export const ConceptDefinition: React.FC<ConceptDefinitionProps> = ({
  term,
  definition,
  accent = "blue",
  delay = 0,
  keywords,
}) => {
  const theme = useTheme();
  const a = useAccent(accent);
  return (
    <Appear delay={delay} from="up">
      <div
        style={{
          width: 900,
          borderRadius: 40,
          background: theme.colors.surface,
          border: `4px solid ${theme.colors.line}`,
          borderLeft: `18px solid ${a.solid}`,
          padding: "44px 48px",
          boxShadow: "0 14px 36px rgba(27,31,36,0.07)",
          display: "flex",
          flexDirection: "column",
          gap: 22,
        }}
      >
        <Txt size={64} weight={800} color={a.solid}>
          {term}
        </Txt>
        <AnimatedText text={definition} size={46} weight={500} delay={delay + 12} gap={2} keywords={keywords} keywordTone={accent === "ink" ? "blue" : accent} />
      </div>
    </Appear>
  );
};

export type ProgressDotsProps = { value: number; accent?: AccentName; width?: number };

/** Thin determinate bar, value 0..1. */
export const ProgressBar: React.FC<ProgressDotsProps> = ({ value, accent = "blue", width = 600 }) => {
  const theme = useTheme();
  const a = useAccent(accent);
  return (
    <div style={{ width, height: 14, borderRadius: 7, background: theme.colors.inkTint, overflow: "hidden" }}>
      <div style={{ width: `${Math.min(1, Math.max(0, value)) * 100}%`, height: "100%", background: a.solid, borderRadius: 7 }} />
    </div>
  );
};

/** Re-exported so scenes can animate a counter without importing helpers separately. */
export const useEntrance = (delay = 0, duration = 22) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  return { settle: settle(frame, fps, delay, duration), fade: progress(frame, delay, 14, easings.smooth) };
};
