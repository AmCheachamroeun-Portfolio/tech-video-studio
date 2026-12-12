import React from "react";
import { useCurrentFrame } from "remotion";
import { PRODUCTS, priceText, ProductArt, SHOP_NAME } from "../../../components/web/products";
import { useTheme } from "../../../config/ThemeContext";
import { easings, progress } from "../../../lib/animation";
import type { Events } from "../timeline";

export const PRODUCT_DESIGN = { width: 874, height: 460 } as const;
/** Design-space centre of the Add to Cart button. */
export const PRODUCT_BUTTON = { x: 270, y: 408 };

/** The same shop's product page with a cart: one application, two rendering strategies. */
export const ProductPage: React.FC<{ e: Events; width: number; height: number }> = ({ e, width, height }) => {
  const frame = useCurrentFrame();
  const theme = useTheme();
  const c = theme.colors;
  const scale = Math.min(width / PRODUCT_DESIGN.width, height / PRODUCT_DESIGN.height);
  const product = PRODUCTS[0];
  const added = frame >= e.combine.add + 8;
  const item = progress(frame, e.combine.add + 14, 14);
  const empty = 1 - progress(frame, e.combine.add + 6, 8, easings.exit);
  const ssr = progress(frame, e.combine.ssr, 16, easings.smooth);
  const csr = progress(frame, e.combine.csr, 16, easings.smooth);
  const split = progress(frame, e.combine.regions, 16);
  const t = (size: number, weight = 600, color = c.ink): React.CSSProperties => ({ fontFamily: theme.fonts.latin, fontSize: size, fontWeight: weight, color, whiteSpace: "nowrap", lineHeight: 1.2 });
  const region = (left: number, w: number, color: string, tint: string, on: number, label: string) => (
    <>
      <div style={{ position: "absolute", left, top: 8, width: w, height: 444, boxSizing: "border-box", borderRadius: 20, border: `${3 + 3 * on}px ${on > 0.5 ? "solid" : "dashed"} ${on > 0.5 ? color : c.line}`, opacity: split }} />
      <div style={{ position: "absolute", left: left + 14, top: 18, padding: "6px 18px", borderRadius: 999, background: on > 0.5 ? color : tint, ...t(29, 800, on > 0.5 ? c.surface : c.inkSoft), opacity: on }}>{label}</div>
    </>
  );
  return (
    <div style={{ position: "absolute", left: (width - PRODUCT_DESIGN.width * scale) / 2, top: (height - PRODUCT_DESIGN.height * scale) / 2, width: PRODUCT_DESIGN.width, height: PRODUCT_DESIGN.height, transformOrigin: "0 0", scale: String(scale) }}>
      <div style={{ position: "absolute", left: 34, top: 76, width: 470, height: 190, borderRadius: 18, background: c.backgroundAlt, display: "flex", alignItems: "center", justifyContent: "center" }}>
        <ProductArt kind={product.kind} size={190} />
      </div>
      <div style={{ position: "absolute", left: 38, top: 280, ...t(40, 800) }}>{product.name}</div>
      <div style={{ position: "absolute", left: 38, top: 330, ...t(40, 800, c.emeraldInk) }}>{priceText(product)}</div>
      <div style={{ position: "absolute", left: 38, top: 382, width: 464, height: 54, borderRadius: 16, background: c.emerald, display: "flex", alignItems: "center", justifyContent: "center", ...t(30, 800, c.surface) }}>Add to Cart</div>

      <div style={{ position: "absolute", left: 572, top: 78, width: 268, display: "flex", justifyContent: "space-between", alignItems: "center" }}>
        <span style={t(30, 800, c.emeraldInk)}>{SHOP_NAME} Cart</span>
        <span style={{ width: 40, height: 40, borderRadius: 20, background: added ? c.amber : c.inkTint, display: "flex", alignItems: "center", justifyContent: "center", ...t(24, 800, added ? c.surface : c.inkSoft) }}>{added ? 1 : 0}</span>
      </div>
      <div style={{ position: "absolute", left: 572, top: 140, width: 268, height: 2, background: c.line }} />
      <div style={{ position: "absolute", left: 572, top: 170, opacity: empty, ...t(28, 500, c.inkSoft) }}>Cart is empty</div>
      <div style={{ position: "absolute", left: 572, top: 158, width: 268, opacity: item, translate: `0px ${(1 - item) * 16}px` }}>
        <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
          <ProductArt kind={product.kind} size={64} />
          <div>
            <div style={t(28, 700)}>{product.name}</div>
            <div style={t(28, 800, c.emeraldInk)}>{priceText(product)}</div>
          </div>
        </div>
      </div>
      <div style={{ position: "absolute", left: 572, top: 380, width: 268, display: "flex", justifyContent: "space-between" }}>
        <span style={t(30, 700)}>Total</span>
        <span style={t(30, 800)}>{added ? priceText(product) : "$0"}</span>
      </div>

      {region(14, 512, c.emerald, c.emeraldTint, ssr, "SSR · Product Page")}
      {region(546, 316, c.blue, c.blueTint, csr, "CSR · Cart")}
    </div>
  );
};
