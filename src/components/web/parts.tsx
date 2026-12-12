import React from "react";
import { useCurrentFrame } from "remotion";
import { SPACE } from "../../config/spacing";
import { useTheme } from "../../config/ThemeContext";
import type { AccentName } from "../../types/theme";
import { CheckIcon, IllustrationProps, useAccent } from "../diagrams/illustrations";
import { Spinner } from "../diagrams/nodes";
import { Txt } from "../typography/Txt";

/** Centred pill label used to name what the viewer is looking at (not navigation). */
export const Label: React.FC<{
  x: number;
  y: number;
  text: string;
  accent?: AccentName;
  size?: number;
  solid?: boolean;
  opacity?: number;
  icon?: React.ReactNode;
}> = ({ x, y, text, accent = "emerald", size = 36, solid = false, opacity = 1, icon }) => {
  const theme = useTheme();
  const c = theme.colors;
  const a = useAccent(accent);
  if (opacity <= 0.001) {
    return null;
  }
  const ink = accent === "emerald" ? c.emeraldInk : accent === "amber" ? c.amberInk : a.solid;
  return (
    <div style={{ position: "absolute", left: x, top: y, translate: `-50% calc(-50% + ${(1 - opacity) * 10}px)`, opacity, display: "flex", alignItems: "center", gap: 12, padding: "8px 24px", borderRadius: 999, background: solid ? ink : a.tint, whiteSpace: "nowrap" }}>
      {icon}
      <Txt size={size} weight={700} color={solid ? c.surface : ink}>
        {text}
      </Txt>
    </div>
  );
};

/** The "who builds the page" token. It physically moves from the Browser to the Server. */
export const RenderBadge: React.FC<{ x: number; y: number; text: string; opacity?: number; active?: boolean; accent?: AccentName; scale?: number }> = ({ x, y, text, opacity = 1, active = false, accent = "amber", scale = 1 }) => {
  const frame = useCurrentFrame();
  const theme = useTheme();
  const c = theme.colors;
  const a = useAccent(accent);
  if (opacity <= 0.001) {
    return null;
  }
  return (
    <div style={{ position: "absolute", left: x, top: y, translate: "-50% -50%", scale: String(scale), opacity, display: "flex", alignItems: "center", gap: 12, padding: "8px 24px 8px 16px", borderRadius: 999, background: c.surface, border: `4px solid ${a.solid}`, boxShadow: `0 14px 30px rgba(${c.shadow},0.16)`, whiteSpace: "nowrap" }}>
      <svg width={40} height={40} viewBox="0 0 40 40" style={{ rotate: `${active ? frame * 4 : 0}deg` }} aria-hidden>
        {Array.from({ length: 8 }, (_, i) => (
          <rect key={i} x={17} y={2} width={6} height={9} rx={2} fill={a.solid} transform={`rotate(${i * 45} 20 20)`} />
        ))}
        <circle cx={20} cy={20} r={12} fill={a.solid} />
        <circle cx={20} cy={20} r={5} fill={c.surface} />
      </svg>
      <Txt size={32} weight={800}>
        {text}
      </Txt>
    </div>
  );
};

/** Backend API: a service with endpoints (for use with `NodeCard`). */
export const ApiIllustration: React.FC<IllustrationProps> = ({ size = 100, active }) => {
  const c = useTheme().colors;
  return (
    <svg width={size} height={size} viewBox="0 0 100 100" aria-hidden>
      <rect x={10} y={18} width={80} height={64} rx={14} fill={active ? c.emeraldTint : c.inkTint} stroke={active ? c.emerald : c.inkSoft} strokeWidth={4} />
      <path d="M36 38 L22 50 L36 62 M64 38 L78 50 L64 62 M56 34 L44 66" fill="none" stroke={c.ink} strokeWidth={6} strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
};

/** Mouse pointer; `press` 0 → 1 → 0 draws a click ring. */
export const Cursor: React.FC<{ x: number; y: number; press?: number; opacity?: number }> = ({ x, y, press = 0, opacity = 1 }) => {
  const c = useTheme().colors;
  if (opacity <= 0.001) {
    return null;
  }
  return (
    <svg width={90} height={90} viewBox="0 0 90 90" style={{ position: "absolute", left: x - 30, top: y - 30, opacity, overflow: "visible" }} aria-hidden>
      {press > 0.001 ? <circle cx={30} cy={30} r={12 + 28 * press} fill="none" stroke={c.amber} strokeWidth={5} opacity={1 - press} /> : null}
      <path d="M30 30 L30 74 L41 64 L49 82 L58 78 L50 61 L65 60 Z" fill={c.ink} stroke={c.surface} strokeWidth={3.5} strokeLinejoin="round" />
    </svg>
  );
};

export type StepState = "idle" | "loading" | "done";

/**
 * A short ordered flow with loading states, for conceptual comparisons. Deliberately no time axis,
 * bars or numbers: it shows what has to happen, never how long it takes.
 */
export const StepFlow: React.FC<{
  x: number;
  y: number;
  width: number;
  steps: readonly { text: string; state: StepState; strong?: boolean }[];
  accent?: AccentName;
  /** Distance from one row to the next, including the gap. */
  rowHeight?: number;
  /** Space between two rows. */
  gap?: number;
  opacity?: number;
}> = ({ x, y, width, steps, accent = "blue", rowHeight = 66, gap = SPACE.step, opacity = 1 }) => {
  const theme = useTheme();
  const c = theme.colors;
  const a = useAccent(accent);
  if (opacity <= 0.001) {
    return null;
  }
  return (
    <div style={{ position: "absolute", left: x, top: y, width, opacity }}>
      {steps.map((step, i) => (
        <div key={step.text} style={{ position: "relative", height: rowHeight }}>
          {i < steps.length - 1 ? (
            <div style={{ position: "absolute", left: 24, top: rowHeight - gap - 6, width: 4, height: gap + 10, borderRadius: 2, background: step.state === "done" ? c.success : c.line }} />
          ) : null}
          <div style={{ position: "absolute", inset: `0 0 ${gap}px 0`, display: "flex", alignItems: "center", gap: 12, padding: "0 10px", borderRadius: 18, background: step.state === "loading" ? a.tint : step.strong && step.state === "done" ? c.emeraldTint : "rgba(255,255,255,0.82)", border: `3px solid ${step.state === "loading" ? a.solid : step.strong && step.state === "done" ? c.success : c.line}` }}>
            <div style={{ width: 32, height: 32, flexShrink: 0, display: "flex", alignItems: "center", justifyContent: "center" }}>
              {step.state === "loading" ? (
                <Spinner size={30} color={a.solid} stroke={5} />
              ) : step.state === "done" ? (
                <div style={{ width: 32, height: 32, borderRadius: 16, background: c.success, color: c.surface, display: "flex", alignItems: "center", justifyContent: "center" }}>
                  <CheckIcon size={22} />
                </div>
              ) : (
                <div style={{ width: 14, height: 14, borderRadius: 7, background: c.line }} />
              )}
            </div>
            <Txt size={29} weight={step.strong ? 800 : 600} color={step.state === "idle" ? c.inkSoft : c.ink} style={{ whiteSpace: "nowrap" }}>
              {step.text}
            </Txt>
          </div>
        </div>
      ))}
    </div>
  );
};

/** Search engine: a query box with a crawler's magnifier. */
export const SearchEngineBar: React.FC<{ x: number; y: number; width: number; query: string; opacity?: number }> = ({ x, y, width, query, opacity = 1 }) => {
  const frame = useCurrentFrame();
  const theme = useTheme();
  const c = theme.colors;
  if (opacity <= 0.001) {
    return null;
  }
  const scan = Math.sin(frame / 22) * 6;
  return (
    <div style={{ position: "absolute", left: x - width / 2, top: y - 44, width, height: 88, opacity, boxSizing: "border-box", borderRadius: 44, background: c.surface, border: `3px solid ${c.line}`, boxShadow: `0 16px 34px rgba(${c.shadow},0.10)`, display: "flex", alignItems: "center", gap: 20, padding: "0 30px" }}>
      <svg width={46} height={46} viewBox="0 0 46 46" style={{ translate: `${scan}px 0px` }} aria-hidden>
        <circle cx={19} cy={19} r={13} fill="none" stroke={c.emerald} strokeWidth={6} />
        <path d="M29 29 L41 41" stroke={c.emerald} strokeWidth={7} strokeLinecap="round" />
      </svg>
      <Txt size={32} weight={600} tone="soft" style={{ flex: 1, whiteSpace: "nowrap" }}>
        {query}
      </Txt>
      <Txt size={30} weight={800} tone="emerald" style={{ whiteSpace: "nowrap" }}>
        Search Engine
      </Txt>
    </div>
  );
};
