import React from "react";
import { useTheme } from "../../config/ThemeContext";
import type { Box } from "../../lib/keyframes";

export const WINDOW_CHROME = 64;

/**
 * Browser window placed by a `Box`, so it can move and resize continuously. The page area is a
 * positioned container; its content is responsible for fitting (see `ShopPage`).
 */
export const Window: React.FC<{
  box: Box;
  url: string;
  /** Border colour; default is a quiet hairline. */
  tone?: string;
  /** Extra glow ring, 0 → 1, to move attention here. */
  focus?: number;
  children?: React.ReactNode;
}> = ({ box, url, tone, focus = 0, children }) => {
  const theme = useTheme();
  const c = theme.colors;
  if (box.o <= 0.001) {
    return null;
  }
  const small = box.w < 560;
  return (
    <div
      style={{
        position: "absolute",
        left: box.x,
        top: box.y,
        width: box.w,
        height: box.h,
        opacity: box.o,
        boxSizing: "border-box",
        borderRadius: 26,
        background: c.surface,
        border: `3px solid ${tone ?? c.line}`,
        boxShadow: `0 20px 44px rgba(${c.shadow},0.10)${focus > 0 ? `, 0 0 0 ${10 * focus}px ${c.glow}` : ""}`,
        display: "flex",
        flexDirection: "column",
      }}
    >
      <div
        style={{
          height: WINDOW_CHROME,
          flexShrink: 0,
          boxSizing: "border-box",
          background: c.backgroundAlt,
          borderBottom: `2px solid ${c.line}`,
          borderRadius: "23px 23px 0 0",
          display: "flex",
          alignItems: "center",
          gap: small ? 8 : 10,
          padding: small ? "0 14px" : "0 22px",
        }}
      >
        {[c.amber, c.line, c.line].map((dot, i) => (
          <div key={i} style={{ width: small ? 11 : 14, height: small ? 11 : 14, borderRadius: 7, background: dot, flexShrink: 0 }} />
        ))}
        <div
          style={{
            marginLeft: 8,
            flex: 1,
            height: 40,
            borderRadius: 20,
            background: c.surface,
            display: "flex",
            alignItems: "center",
            padding: "0 16px",
            fontFamily: theme.fonts.mono,
            fontSize: small ? 20 : 25,
            color: c.inkSoft,
            whiteSpace: "nowrap",
          }}
        >
          {url}
        </div>
      </div>
      <div style={{ position: "relative", flex: 1, minHeight: 0 }}>{children}</div>
    </div>
  );
};
