const KHMER = /[ក-៿᧠-᧿]/;

export const hasKhmer = (text: string): boolean => KHMER.test(text);

export const detectLanguage = (text: string): "km" | "en" | "mixed" => {
  const khmer = hasKhmer(text);
  const latin = /[A-Za-z]/.test(text);
  if (khmer && latin) {
    return "mixed";
  }
  return khmer ? "km" : "en";
};

type SegmenterCtor = new (
  locale: string,
  options: { granularity: "word" },
) => { segment: (input: string) => Iterable<{ segment: string; isWordLike?: boolean }> };

const getSegmenter = (locale: string) => {
  const ctor = (Intl as unknown as { Segmenter?: SegmenterCtor }).Segmenter;
  if (!ctor) {
    return null;
  }
  try {
    return new ctor(locale, { granularity: "word" });
  } catch {
    return null;
  }
};

/**
 * Splits text into display tokens that are safe to animate individually.
 * Khmer has no spaces, so it is segmented with ICU word rules; characters are never split,
 * which would break Khmer shaping (clusters, vowel signs, coeng).
 * Whitespace is kept as separate tokens so layout is preserved.
 */
export const splitTokens = (text: string): string[] => {
  const segmenter = getSegmenter(hasKhmer(text) ? "km" : "en");
  if (segmenter) {
    return Array.from(segmenter.segment(text), (s) => s.segment);
  }
  return text.split(/(\s+)/).filter((t) => t.length > 0);
};

/** Words only (no whitespace tokens), each trimmed. */
export const splitWords = (text: string): string[] =>
  splitTokens(text).filter((t) => t.trim().length > 0);

const escapeRegExp = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

export type TextPart = { text: string; keyword: boolean };

/** Splits text into plain and keyword parts. Latin keywords match whole words, case-insensitively. */
export const splitByKeywords = (text: string, keywords: string[] = []): TextPart[] => {
  const cleaned = keywords.map((k) => k.trim()).filter(Boolean);
  if (cleaned.length === 0) {
    return [{ text, keyword: false }];
  }
  const pattern = cleaned
    .sort((a, b) => b.length - a.length)
    .map((k) => {
      const body = escapeRegExp(k);
      return /^[A-Za-z0-9]/.test(k) && /[A-Za-z0-9]$/.test(k)
        ? `(?<![A-Za-z0-9])${body}(?![A-Za-z0-9])`
        : body;
    })
    .join("|");
  const regex = new RegExp(`(${pattern})`, "gi");
  const parts: TextPart[] = [];
  let last = 0;
  for (const match of text.matchAll(regex)) {
    const index = match.index ?? 0;
    if (index > last) {
      parts.push({ text: text.slice(last, index), keyword: false });
    }
    parts.push({ text: match[0], keyword: true });
    last = index + match[0].length;
  }
  if (last < text.length) {
    parts.push({ text: text.slice(last), keyword: false });
  }
  return parts.length > 0 ? parts : [{ text, keyword: false }];
};
