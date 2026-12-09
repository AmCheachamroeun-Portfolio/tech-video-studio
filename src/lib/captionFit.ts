import { hasKhmer } from "./text";

/**
 * Rough characters-per-line for a caption, so cues can be paginated to at most two lines.
 * Averages measured with Inter 700 (Latin ≈ 0.56 em/char) and Kantumruy Pro 700 (Khmer ≈ 0.50 em/char,
 * clusters are narrow). Intentionally conservative: a caption that "fits" by this estimate has headroom.
 */
export const EM_PER_CHAR = { latin: 0.58, khmer: 0.52 } as const;

export const charsPerLine = (text: string, fontSize: number, maxWidth: number): number => {
  const em = hasKhmer(text) ? EM_PER_CHAR.khmer : EM_PER_CHAR.latin;
  return Math.floor(maxWidth / (fontSize * em));
};

/** Budget for two lines of caption. */
export const twoLineBudget = (text: string, fontSize: number, maxWidth: number): number =>
  charsPerLine(text, fontSize, maxWidth) * 2;

export const fitsTwoLines = (text: string, fontSize = 48, maxWidth = 880): boolean =>
  text.length <= twoLineBudget(text, fontSize, maxWidth);
