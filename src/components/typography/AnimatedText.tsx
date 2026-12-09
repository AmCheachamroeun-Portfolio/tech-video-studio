import React from "react";
import { useCurrentFrame, useVideoConfig } from "remotion";
import { useTheme } from "../../config/ThemeContext";
import { directionVector, settle } from "../../lib/animation";
import { hasKhmer, splitByKeywords, splitTokens } from "../../lib/text";
import { Txt, TxtProps } from "./Txt";

export type AnimatedTextProps = Omit<TxtProps, "children"> & {
  text: string;
  delay?: number;
  /** Frames between consecutive words. */
  gap?: number;
  duration?: number;
  distance?: number;
  /** Words matched here are drawn in the accent colour. */
  keywords?: string[];
  keywordTone?: "blue" | "teal" | "orange" | "emerald" | "amber";
};

/**
 * Word-by-word reveal. Words are split with ICU segmentation, so Khmer is never cut inside a
 * character cluster and is shaped correctly by the browser.
 */
export const AnimatedText: React.FC<AnimatedTextProps> = ({
  text,
  delay = 0,
  gap = 3,
  duration = 20,
  distance = 28,
  keywords,
  keywordTone = "orange",
  ...txt
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const theme = useTheme();
  const tokens = splitTokens(text);
  const keywordRanges: [number, number][] = [];
  let at = 0;
  for (const part of splitByKeywords(text, keywords)) {
    if (part.keyword) {
      keywordRanges.push([at, at + part.text.length]);
    }
    at += part.text.length;
  }
  const v = directionVector("up");
  let offset = 0;
  let wordIndex = 0;
  return (
    <Txt {...txt} khmer={hasKhmer(text)}>
      {tokens.map((token, i) => {
        const tokenStart = offset;
        offset += token.length;
        if (token.trim().length === 0) {
          return (
            <span key={i} style={{ whiteSpace: "pre-wrap" }}>
              {token}
            </span>
          );
        }
        const isKeyword = keywordRanges.some(([s, e]) => tokenStart >= s && tokenStart < e);
        const p = settle(frame, fps, delay + wordIndex * gap, duration);
        wordIndex += 1;
        return (
          <span
            key={i}
            style={{
              display: "inline-block",
              opacity: Math.min(1, p * 1.6),
              translate: `0px ${v.y * distance * (1 - p)}px`,
              color: isKeyword ? theme.colors[keywordTone] : undefined,
              whiteSpace: "pre-wrap",
            }}
          >
            {token}
          </span>
        );
      })}
    </Txt>
  );
};
