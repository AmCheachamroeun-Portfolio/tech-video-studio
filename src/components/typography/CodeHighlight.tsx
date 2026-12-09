import React from "react";
import { useCurrentFrame } from "remotion";
import { useTheme } from "../../config/ThemeContext";
import { easings, progress } from "../../lib/animation";

export type CodeLanguage = "ts" | "java" | "json" | "http" | "sql" | "shell" | "plain";

export type LineHighlight = {
  /** 1-based line numbers. */
  lines: number[];
  /** Frame (inside the current Sequence) where the highlight begins. */
  start: number;
  /** Frame where it fades out again. Omit to keep it. */
  end?: number;
};

export type CodeHighlightProps = {
  code: string;
  language?: CodeLanguage;
  fontSize?: number;
  highlights?: LineHighlight[];
  showLineNumbers?: boolean;
  /** Dim every line that is not highlighted while a highlight is active. */
  focus?: boolean;
  width?: number;
};

const KEYWORDS: Record<CodeLanguage, string[]> = {
  ts: ["const", "let", "return", "async", "await", "function", "import", "from", "export", "if", "else", "new", "type"],
  java: ["public", "private", "class", "return", "void", "new", "static", "final", "import", "package", "if", "else", "String", "int"],
  json: ["true", "false", "null"],
  http: ["GET", "POST", "PUT", "PATCH", "DELETE", "HTTP"],
  sql: ["SELECT", "FROM", "WHERE", "INSERT", "INTO", "VALUES", "UPDATE", "SET", "JOIN", "ON", "LIMIT", "ORDER", "BY"],
  shell: ["docker", "kubectl", "npm", "git", "curl"],
  plain: [],
};

type Token = { text: string; kind: "keyword" | "string" | "number" | "comment" | "plain" };

const tokenize = (line: string, language: CodeLanguage): Token[] => {
  const keywordPattern = KEYWORDS[language].length > 0 ? `\\b(?:${KEYWORDS[language].join("|")})\\b` : "(?!)";
  const regex = new RegExp(
    `(\\/\\/.*$|#.*$)|("(?:[^"\\\\]|\\\\.)*"|'(?:[^'\\\\]|\\\\.)*')|(${keywordPattern})|(\\b\\d+(?:\\.\\d+)?\\b)`,
    "g",
  );
  const tokens: Token[] = [];
  let last = 0;
  for (const m of line.matchAll(regex)) {
    const index = m.index ?? 0;
    if (index > last) {
      tokens.push({ text: line.slice(last, index), kind: "plain" });
    }
    const kind: Token["kind"] = m[1] ? "comment" : m[2] ? "string" : m[3] ? "keyword" : "number";
    tokens.push({ text: m[0], kind });
    last = index + m[0].length;
  }
  if (last < line.length) {
    tokens.push({ text: line.slice(last), kind: "plain" });
  }
  return tokens;
};

export const CodeHighlight: React.FC<CodeHighlightProps> = ({
  code,
  language = "ts",
  fontSize = 34,
  highlights = [],
  showLineNumbers = true,
  focus = true,
  width,
}) => {
  const frame = useCurrentFrame();
  const theme = useTheme();
  const lh = Math.round(fontSize * 1.55);
  const lines = code.split("\n");
  const colors: Record<Token["kind"], string> = {
    keyword: theme.colors.blue,
    string: theme.colors.teal,
    number: theme.colors.orange,
    comment: theme.colors.inkSoft,
    plain: theme.colors.ink,
  };

  const strengthFor = (lineNumber: number): number => {
    let best = 0;
    for (const h of highlights) {
      if (!h.lines.includes(lineNumber)) {
        continue;
      }
      const inP = progress(frame, h.start, 14, easings.smooth);
      const outP = h.end === undefined ? 0 : progress(frame, h.end, 12, easings.exit);
      best = Math.max(best, inP * (1 - outP));
    }
    return best;
  };

  const anyActive = highlights.some((h) => {
    const inP = progress(frame, h.start, 14, easings.smooth);
    const outP = h.end === undefined ? 0 : progress(frame, h.end, 12, easings.exit);
    return inP * (1 - outP) > 0.01;
  });

  return (
    <div style={{ fontFamily: theme.fonts.mono, fontSize, width }}>
      {lines.map((line, i) => {
        const strength = strengthFor(i + 1);
        const dim = focus && anyActive ? 0.38 + 0.62 * strength : 1;
        return (
          <div
            key={i}
            style={{
              position: "relative",
              height: lh,
              lineHeight: `${lh}px`,
              whiteSpace: "pre",
              opacity: dim,
              display: "flex",
            }}
          >
            <div
              style={{
                position: "absolute",
                left: -16,
                right: -16,
                top: 2,
                bottom: 2,
                borderRadius: 10,
                background: theme.colors.orangeTint,
                opacity: strength,
                scale: `${0.97 + 0.03 * strength} 1`,
                transformOrigin: "left center",
              }}
            />
            {showLineNumbers ? (
              <span style={{ position: "relative", width: fontSize * 1.6, color: theme.colors.inkSoft, opacity: 0.7 }}>
                {i + 1}
              </span>
            ) : null}
            <span style={{ position: "relative" }}>
              {tokenize(line, language).map((t, j) => (
                <span key={j} style={{ color: colors[t.kind], fontWeight: t.kind === "keyword" ? 700 : 500 }}>
                  {t.text}
                </span>
              ))}
            </span>
          </div>
        );
      })}
    </div>
  );
};
