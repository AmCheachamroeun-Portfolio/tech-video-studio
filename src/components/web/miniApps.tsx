import React from "react";
import { useTheme } from "../../config/ThemeContext";
import type { Box } from "../../lib/keyframes";
import { ProductArt, PRODUCTS, priceText, SHOP_NAME } from "./products";

/**
 * Miniature application interfaces for "when to use it" moments. Each is drawn on a 420×260 design
 * canvas and scaled, so they read as real screens rather than icons.
 */
export const MINI_DESIGN = { width: 420, height: 260 } as const;

export type MiniAppKind = "dashboard" | "internal" | "tasks" | "shop" | "news" | "content";

export const MINI_APP_TITLES: Record<MiniAppKind, string> = {
  dashboard: "Admin Dashboard",
  internal: "Internal System",
  tasks: "Task Management",
  shop: "E-commerce",
  news: "News Website",
  content: "Public Pages",
};

const useText = () => {
  const theme = useTheme();
  return (size: number, weight = 600, color = theme.colors.ink): React.CSSProperties => ({
    fontFamily: theme.fonts.latin,
    fontSize: size,
    fontWeight: weight,
    color,
    whiteSpace: "nowrap",
    lineHeight: 1.2,
  });
};

const Body: React.FC<{ kind: MiniAppKind }> = ({ kind }) => {
  const c = useTheme().colors;
  const t = useText();
  const abs = (left: number, top: number, width: number, height: number): React.CSSProperties => ({ position: "absolute", left, top, width, height, boxSizing: "border-box" });
  if (kind === "dashboard") {
    return (
      <>
        <div style={{ ...abs(0, 0, 74, 214), background: c.ink }}>
          {[0, 1, 2, 3].map((i) => (
            <div key={i} style={{ ...abs(16, 20 + i * 34, 42, 10), borderRadius: 5, background: i === 0 ? c.teal : c.inkSoft }} />
          ))}
        </div>
        {["Orders", "Users", "Stock"].map((label, i) => (
          <div key={label} style={{ ...abs(86 + i * 110, 12, 102, 68), borderRadius: 10, border: `2px solid ${c.line}`, padding: "6px 10px" }}>
            <div style={t(19, 600, c.inkSoft)}>{label}</div>
            <div style={t(27, 800)}>{["128", "56", "342"][i]}</div>
          </div>
        ))}
        <svg width={322} height={112} viewBox="0 0 322 112" style={abs(86, 90, 322, 112)} aria-hidden>
          {[46, 70, 58, 88, 66, 100, 80].map((h, i) => (
            <rect key={i} x={6 + i * 45} y={108 - h} width={28} height={h} rx={5} fill={i === 5 ? c.emerald : c.teal} opacity={i === 5 ? 1 : 0.45} />
          ))}
          <path d="M0 110 H322" stroke={c.line} strokeWidth={3} />
        </svg>
      </>
    );
  }
  if (kind === "internal") {
    const rows = [["Leave request", "Pending"], ["Expense report", "Approved"], ["IT ticket", "Open"], ["Contract", "Approved"]];
    return (
      <>
        <div style={{ ...abs(14, 10, 392, 36), borderRadius: 8, background: c.backgroundAlt, display: "flex", justifyContent: "space-between", alignItems: "center", padding: "0 12px" }}>
          <span style={t(20, 800)}>Staff requests</span>
          <span style={t(18, 600, c.inkSoft)}>Signed in</span>
        </div>
        {rows.map(([name, state], i) => (
          <div key={name} style={{ ...abs(14, 54 + i * 39, 392, 36), borderBottom: `2px solid ${c.line}`, display: "flex", justifyContent: "space-between", alignItems: "center", padding: "0 12px" }}>
            <span style={t(21)}>{name}</span>
            <span style={{ ...t(18, 700, state === "Approved" ? c.emeraldInk : c.amberInk), background: state === "Approved" ? c.emeraldTint : c.amberTint, borderRadius: 8, padding: "2px 10px" }}>{state}</span>
          </div>
        ))}
      </>
    );
  }
  if (kind === "tasks") {
    return (
      <>
        {["To do", "Doing", "Done"].map((col, i) => (
          <div key={col} style={{ ...abs(10 + i * 137, 10, 126, 194), borderRadius: 10, background: c.backgroundAlt, padding: 8 }}>
            <div style={t(20, 800)}>{col}</div>
            {Array.from({ length: [3, 2, 2][i] }, (_, j) => (
              <div key={j} style={{ marginTop: 8, height: 42, borderRadius: 8, background: c.surface, border: `2px solid ${c.line}`, borderLeft: `7px solid ${[c.blue, c.amber, c.success][i]}`, display: "flex", alignItems: "center", padding: "0 8px" }}>
                <span style={t(17)}>{[["Design", "API", "Test"], ["Login", "Report"], ["Setup", "Docs"]][i][j]}</span>
              </div>
            ))}
          </div>
        ))}
      </>
    );
  }
  if (kind === "shop") {
    return (
      <>
        <div style={{ ...abs(14, 8, 392, 34), borderBottom: `2px solid ${c.line}` }}>
          <span style={t(23, 800, c.emeraldInk)}>{SHOP_NAME}</span>
        </div>
        {PRODUCTS.map((p, i) => (
          <div key={p.kind} style={{ ...abs(14 + i * 134, 50, 124, 156), borderRadius: 10, border: `2px solid ${c.line}`, display: "flex", flexDirection: "column", alignItems: "center" }}>
            <ProductArt kind={p.kind} size={74} />
            <span style={t(19, 700)}>{p.name}</span>
            <span style={t(22, 800, c.emeraldInk)}>{priceText(p)}</span>
            <div style={{ marginTop: 3, width: 96, height: 22, borderRadius: 7, background: c.emerald }} />
          </div>
        ))}
      </>
    );
  }
  if (kind === "news") {
    return (
      <>
        <div style={{ ...abs(14, 8, 392, 36), borderBottom: `3px solid ${c.ink}` }}>
          <span style={t(25, 800)}>Daily News</span>
        </div>
        <div style={{ ...abs(14, 54, 176, 104), borderRadius: 8, background: c.blueTint }}>
          <svg width={176} height={104} viewBox="0 0 176 104" aria-hidden>
            <circle cx={132} cy={30} r={14} fill={c.amber} opacity={0.7} />
            <path d="M0 104 L52 46 L92 84 L124 62 L176 104 Z" fill={c.teal} opacity={0.6} />
          </svg>
        </div>
        <div style={{ ...abs(202, 52, 204, 110), ...t(23, 800), whiteSpace: "normal" }}>City opens a new tech center</div>
        {[0, 1].map((i) => (
          <div key={i} style={{ ...abs(14, 168 + i * 20, i === 0 ? 392 : 300, 10), borderRadius: 5, background: c.line }} />
        ))}
      </>
    );
  }
  return (
    <>
      <div style={{ ...abs(18, 14, 384, 34), ...t(26, 800) }}>Getting started</div>
      {[0, 1, 2].map((i) => (
        <div key={i} style={{ ...abs(18, 60 + i * 22, [384, 360, 250][i], 11), borderRadius: 5, background: c.line }} />
      ))}
      <div style={{ ...abs(18, 130, 384, 66), borderRadius: 10, background: c.emeraldTint, ...t(20, 700, c.emeraldInk), display: "flex", alignItems: "center", padding: "0 16px" }}>Anyone can read this page</div>
    </>
  );
};

/** A titled mini application window placed by a `Box`. The title sits inside the window chrome. */
export const MiniApp: React.FC<{ kind: MiniAppKind; box: Box; tone?: string; title?: string }> = ({ kind, box, tone, title }) => {
  const theme = useTheme();
  const c = theme.colors;
  if (box.o <= 0.001) {
    return null;
  }
  const scale = Math.min(box.w / MINI_DESIGN.width, box.h / MINI_DESIGN.height);
  return (
    <div style={{ position: "absolute", left: box.x + (box.w - MINI_DESIGN.width * scale) / 2, top: box.y + (box.h - MINI_DESIGN.height * scale) / 2, width: MINI_DESIGN.width, height: MINI_DESIGN.height, transformOrigin: "0 0", scale: String(scale), opacity: box.o, boxSizing: "border-box", borderRadius: 18, background: c.surface, border: `3px solid ${tone ?? c.line}`, boxShadow: `0 16px 32px rgba(${c.shadow},0.10)` }}>
      <div style={{ height: 46, background: c.backgroundAlt, borderRadius: "15px 15px 0 0", display: "flex", alignItems: "center", gap: 8, padding: "0 14px" }}>
        {[c.amber, c.line, c.line].map((d, i) => (
          <div key={i} style={{ width: 10, height: 10, borderRadius: 5, background: d }} />
        ))}
        <span style={{ marginLeft: 8, fontFamily: theme.fonts.latin, fontSize: 26, fontWeight: 800, color: c.ink, whiteSpace: "nowrap" }}>{title ?? MINI_APP_TITLES[kind]}</span>
      </div>
      <div style={{ position: "relative", height: 214 - 6 }}>
        <Body kind={kind} />
      </div>
    </div>
  );
};
