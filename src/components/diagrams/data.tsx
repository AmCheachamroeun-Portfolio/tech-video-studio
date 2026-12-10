import React from "react";
import { useCurrentFrame, useVideoConfig } from "remotion";
import { useTheme } from "../../config/ThemeContext";
import { easings, progress, settle } from "../../lib/animation";
import { USER_LIST } from "../../lib/layout";
import type { AccentName } from "../../types/theme";
import { Txt } from "../typography/Txt";
import { useAccent } from "./illustrations";

export type UserRecord = { id: number; name: string; email?: string };

export type UserListViewProps = {
  users: UserRecord[];
  /** Frame where the skeleton placeholders appear. */
  skeletonAt?: number;
  /** Frame where the skeleton gives way to real rows. Omit to keep showing only the skeleton. */
  revealAt?: number;
  accent?: AccentName;
};

/**
 * The page inside a browser window: grey skeleton rows first, then the real user rows.
 * Row geometry comes from USER_LIST so `browserHeightFor(users.length)` always fits it.
 */
export const UserListView: React.FC<UserListViewProps> = ({ users, skeletonAt = 0, revealAt, accent = "emerald" }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const theme = useTheme();
  const a = useAccent(accent);
  const skeleton = progress(frame, skeletonAt, 14, easings.smooth);
  const swap = revealAt === undefined ? 0 : progress(frame, revealAt - 4, 10, easings.smooth);
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: USER_LIST.rowGap }}>
      {users.map((user, i) => {
        const rowIn = revealAt === undefined ? 0 : settle(frame, fps, revealAt + i * 6, 18);
        return (
          <div key={user.id} style={{ position: "relative", height: USER_LIST.rowHeight }}>
            <div
              style={{
                position: "absolute",
                inset: 0,
                display: "flex",
                alignItems: "center",
                gap: 16,
                opacity: skeleton * (1 - swap),
              }}
            >
              <div style={{ width: 40, height: 40, borderRadius: 20, background: theme.colors.inkTint }} />
              <div style={{ height: 24, width: `${[62, 44, 54][i % 3]}%`, borderRadius: 12, background: theme.colors.inkTint }} />
            </div>
            <div
              style={{
                position: "absolute",
                inset: 0,
                display: "flex",
                alignItems: "center",
                gap: 16,
                padding: "0 18px",
                borderRadius: 18,
                background: a.tint,
                opacity: Math.min(1, rowIn * 1.5),
                translate: `0px ${(1 - rowIn) * 14}px`,
              }}
            >
              <div
                style={{
                  width: 40,
                  height: 40,
                  borderRadius: 20,
                  background: a.solid,
                  color: theme.colors.surface,
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  fontFamily: theme.fonts.latin,
                  fontWeight: 700,
                  fontSize: 22,
                }}
              >
                {user.name.charAt(0)}
              </div>
              <Txt size={36} weight={700}>
                {user.name}
              </Txt>
              {user.email ? (
                <Txt mono size={24} tone="soft" weight={500} style={{ marginLeft: "auto" }}>
                  {user.email}
                </Txt>
              ) : null}
            </div>
          </div>
        );
      })}
    </div>
  );
};

export type DataTableProps = {
  x: number;
  y: number;
  width?: number;
  columns: string[];
  /** Share of the width for each column (sums to 1). Defaults to equal columns. */
  columnFractions?: number[];
  rows: (string | number)[][];
  /** Frame the table appears. */
  start: number;
  /** Frame a highlight begins to sweep row by row (e.g. while the rows are being read). */
  sweepAt?: number;
  accent?: AccentName;
  title?: string;
};

export const TABLE_ROW_HEIGHT = 58;
export const TABLE_HEAD_HEIGHT = 56;
export const TABLE_TITLE_HEIGHT = 54;

export const dataTableHeight = (rows: number, titled = true): number =>
  (titled ? TABLE_TITLE_HEIGHT : 0) + TABLE_HEAD_HEIGHT + rows * TABLE_ROW_HEIGHT + 8;

/** Simplified database table (centre at x,y). Rows can be highlighted in sequence. */
export const DataTable: React.FC<DataTableProps> = ({
  x,
  y,
  width = 420,
  columns,
  columnFractions,
  rows,
  start,
  sweepAt,
  accent = "emerald",
  title,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const theme = useTheme();
  const a = useAccent(accent);
  const enter = settle(frame, fps, start, 20);
  const height = dataTableHeight(rows.length, Boolean(title));
  const inner = width - 36 - 6;
  const colWidths = columns.map((_, i) => inner * (columnFractions?.[i] ?? 1 / columns.length));
  return (
    <div
      style={{
        position: "absolute",
        left: x - width / 2,
        top: y - height / 2,
        width,
        height,
        boxSizing: "border-box",
        borderRadius: 22,
        background: theme.colors.surface,
        border: `3px solid ${theme.colors.line}`,
        boxShadow: `0 14px 36px rgba(${theme.colors.shadow},0.08)`,
        opacity: Math.min(1, enter * 1.5),
        translate: `0px ${(1 - enter) * 22}px`,
        padding: "0 18px",
      }}
    >
      {title ? (
        <div style={{ height: TABLE_TITLE_HEIGHT, display: "flex", alignItems: "center" }}>
          <Txt mono size={26} weight={700} tone="emerald">
            {title}
          </Txt>
        </div>
      ) : null}
      <div style={{ height: TABLE_HEAD_HEIGHT, display: "flex", alignItems: "center", borderBottom: `3px solid ${theme.colors.line}` }}>
        {columns.map((c, ci) => (
          <div key={c} style={{ width: colWidths[ci] }}>
            <Txt mono size={22} weight={600} tone="soft">
              {c}
            </Txt>
          </div>
        ))}
      </div>
      {rows.map((row, ri) => {
        const hit = sweepAt === undefined ? 0 : progress(frame, sweepAt + ri * 8, 8, easings.smooth) * (1 - progress(frame, sweepAt + ri * 8 + 14, 10, easings.exit));
        return (
          <div
            key={ri}
            style={{
              height: TABLE_ROW_HEIGHT,
              display: "flex",
              alignItems: "center",
              borderRadius: 12,
              background: hit > 0 ? `${a.tint}` : "transparent",
              boxShadow: hit > 0 ? `inset 5px 0 0 ${a.solid}` : "none",
              opacity: 1,
            }}
          >
            {row.map((cell, ci) => (
              <div key={ci} style={{ width: colWidths[ci], paddingLeft: ci === 0 ? 8 : 0 }}>
                <Txt mono size={24} weight={500}>
                  {String(cell)}
                </Txt>
              </div>
            ))}
          </div>
        );
      })}
    </div>
  );
};

export type JsonCardProps = {
  x: number;
  y: number;
  width?: number;
  /** Lines of pretty-printed JSON. Lines reveal one after another. */
  lines: string[];
  start: number;
  /** Frames between lines. */
  lineGap?: number;
  title?: string;
  accent?: AccentName;
  /** Code size in px (default 24) and the height of one line (default 40). */
  fontSize?: number;
  lineHeight?: number;
};

export const JSON_LINE_HEIGHT = 40;
export const JSON_PADDING = 22;
export const JSON_TITLE_HEIGHT = 52;

export const jsonCardHeight = (lines: number, titled = true, lineHeight = JSON_LINE_HEIGHT): number =>
  (titled ? JSON_TITLE_HEIGHT : JSON_PADDING) + lines * lineHeight + JSON_PADDING;

const tokenColor = (token: string, theme: ReturnType<typeof useTheme>): string => {
  if (/^"[^"]*"$/.test(token)) {
    return theme.colors.emeraldInk;
  }
  if (/^-?\d/.test(token)) {
    return theme.colors.amberInk;
  }
  return theme.colors.inkSoft;
};

/** Lightweight JSON syntax colouring: keys in ink, strings emerald, numbers amber. */
const JsonLine: React.FC<{ text: string }> = ({ text }) => {
  const theme = useTheme();
  const parts = text.split(/("[^"]*"\s*:|"[^"]*"|-?\d+(?:\.\d+)?)/g).filter((p) => p !== "");
  return (
    <>
      {parts.map((p, i) => {
        const isKey = /^"[^"]*"\s*:$/.test(p);
        return (
          <span key={i} style={{ color: isKey ? theme.colors.ink : tokenColor(p, theme), fontWeight: isKey ? 600 : 500, whiteSpace: "pre" }}>
            {p}
          </span>
        );
      })}
    </>
  );
};

/** A JSON document drawn as code, revealed line by line. */
export const JsonCard: React.FC<JsonCardProps> = ({ x, y, width = 420, lines, start, lineGap = 4, title, accent = "emerald", fontSize = 24, lineHeight = JSON_LINE_HEIGHT }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const theme = useTheme();
  const a = useAccent(accent);
  const enter = settle(frame, fps, start, 20);
  const height = jsonCardHeight(lines.length, Boolean(title), lineHeight);
  return (
    <div
      style={{
        position: "absolute",
        left: x - width / 2,
        top: y - height / 2,
        width,
        height,
        boxSizing: "border-box",
        borderRadius: 22,
        background: theme.colors.surface,
        border: `3px solid ${a.solid}`,
        boxShadow: `0 14px 36px rgba(${theme.colors.shadow},0.10)`,
        opacity: Math.min(1, enter * 1.5),
        translate: `0px ${(1 - enter) * 22}px`,
        padding: `0 ${JSON_PADDING}px`,
      }}
    >
      {title ? (
        <div style={{ height: JSON_TITLE_HEIGHT, display: "flex", alignItems: "center" }}>
          <Txt mono size={24} weight={700} tone="emerald">
            {title}
          </Txt>
        </div>
      ) : (
        <div style={{ height: JSON_PADDING }} />
      )}
      {lines.map((line, i) => {
        const p = progress(frame, start + 8 + i * lineGap, 8, easings.smooth);
        return (
          <div
            key={i}
            style={{
              height: lineHeight,
              display: "flex",
              alignItems: "center",
              fontFamily: theme.fonts.mono,
              fontSize,
              opacity: p,
              translate: `${(1 - p) * -10}px 0px`,
            }}
          >
            <JsonLine text={line} />
          </div>
        );
      })}
    </div>
  );
};
