import React from "react";
import { useCurrentFrame, useVideoConfig } from "remotion";
import { useTheme } from "../../config/ThemeContext";
import { easings, progress } from "../../lib/animation";
import { activeCue } from "../../lib/captions";
import { detectLanguage, splitByKeywords, wordGaps } from "../../lib/text";
import type { CaptionCue, CaptionLanguage, CaptionVariant } from "../../types/video";
import { useSafeArea } from "../layouts/SafeArea";

export type SubtitleOverlayProps = {
  cues: CaptionCue[];
  /** Technical terms drawn in the highlight colour. */
  keywords?: string[];
  language?: CaptionLanguage;
  variant?: CaptionVariant;
  /** px. 48 keeps two Khmer lines inside the 165px caption band at 1080px wide. */
  fontSize?: number;
  /** Weight of normal text. Highlighted terms stay at the heaviest weight the font has. */
  weight?: number;
  /** Distance from the bottom edge to the bottom of the caption. Defaults to the format's safe value. */
  bottom?: number;
  /** Highlight the spoken word when the cue carries real word timestamps. */
  wordHighlight?: boolean;
  /** Max width of the caption in px. Defaults to the safe width. */
  maxWidth?: number;
  /** Never wrap inside a highlighted term. */
  keepKeywordsTogether?: boolean;
};

const FADE = 7;

/**
 * Sentence-level captions in a dedicated lower-middle band, clear of the platform UI.
 * Default is "plain": bold dark-emerald text with emerald keywords and no background.
 * Word highlighting only runs for cues that carry real word timestamps; otherwise the
 * sentence is shown whole. Place it outside any Sequence so `useCurrentFrame()` is global.
 */
export const SubtitleOverlay: React.FC<SubtitleOverlayProps> = ({
  cues,
  keywords = [],
  language,
  variant = "plain",
  fontSize = 48,
  weight = 700,
  bottom,
  wordHighlight = true,
  maxWidth,
  keepKeywordsTogether = false,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const theme = useTheme();
  const safe = useSafeArea();
  const ms = (frame / fps) * 1000;
  const cue = activeCue(cues, ms);
  if (!cue) {
    return null;
  }
  const c = theme.colors;
  const startFrame = (cue.startMs / 1000) * fps;
  const endFrame = (cue.endMs / 1000) * fps;
  const inP = progress(frame, startFrame, FADE, easings.smooth);
  const outP = progress(frame, endFrame - FADE, FADE, easings.exit);
  const lang = language ?? detectLanguage(cue.text);
  const khmer = lang === "km" || lang === "mixed" || detectLanguage(cue.text) !== "en";

  const dark = variant === "dark";
  const textColor = dark ? "#FFFFFF" : c.ink;
  const dimColor = dark ? "rgba(255,255,255,0.62)" : c.inkSoft;
  const keywordColor = dark ? "#FFB26B" : c.emeraldInk;
  const keywordWeight = 800;
  const baseWeight = weight;

  const keywordStyle = (): React.CSSProperties =>
    variant === "marker"
      ? { color: keywordColor, fontWeight: keywordWeight, background: c.emeraldTint, borderRadius: "0.22em", padding: "0 0.14em" }
      : { color: keywordColor, fontWeight: keywordWeight };

  const words = wordHighlight && cue.words ? cue.words : null;
  const gaps = words ? wordGaps(cue.text, words) : [];
  const content = words
    ? words.map((w, i) => {
        const active = ms >= w.startMs && ms < w.endMs;
        const past = ms >= w.endMs;
        return (
          <React.Fragment key={i}>
            {gaps[i]}
            <span
              style={{
                color: active ? keywordColor : past ? textColor : dimColor,
                fontWeight: active ? keywordWeight : baseWeight,
                ...(active && variant === "marker" ? { background: c.emeraldTint, borderRadius: "0.22em", padding: "0 0.14em" } : null),
              }}
            >
              {w.text}
            </span>
          </React.Fragment>
        );
      })
    : splitByKeywords(cue.text, keywords).map((part, i) => (
        <span
          key={i}
          style={part.keyword ? { ...keywordStyle(), ...(keepKeywordsTogether ? { whiteSpace: "nowrap" as const } : null) } : { color: textColor, fontWeight: baseWeight }}
        >
          {part.text}
        </span>
      ));

  const box: React.CSSProperties =
    variant === "dark"
      ? {
          padding: khmer ? "20px 38px 26px" : "16px 38px 20px",
          borderRadius: 34,
          background: "rgba(23,55,46,0.92)",
          boxShadow: `0 12px 32px rgba(${c.shadow},0.22)`,
        }
      : variant === "pill"
        ? {
            padding: khmer ? "14px 34px 20px" : "10px 34px 14px",
            borderRadius: 30,
            background: "rgba(255,255,255,0.86)",
            border: `2px solid ${c.line}`,
          }
        : {
            // A soft halo keeps text legible over the grid without drawing a box.
            textShadow: "0 0 14px rgba(252,253,251,0.95), 0 0 4px rgba(252,253,251,0.9)",
          };

  return (
    <div
      style={{
        position: "absolute",
        left: safe.left,
        right: safe.right,
        bottom: bottom ?? safe.captionBottom,
        display: "flex",
        justifyContent: "center",
        opacity: inP * (1 - outP),
        translate: `0px ${(1 - inP) * 12}px`,
      }}
    >
      <div
        lang={khmer ? "km" : "en"}
        style={{
          maxWidth: maxWidth ?? safe.width - safe.left - safe.right,
          fontFamily: khmer ? theme.fonts.khmer : theme.fonts.latin,
          fontSize,
          lineHeight: khmer ? 1.65 : 1.32,
          textAlign: "center",
          letterSpacing: "normal",
          textWrap: "balance",
          overflow: "visible",
          ...box,
        }}
      >
        {content}
      </div>
    </div>
  );
};
