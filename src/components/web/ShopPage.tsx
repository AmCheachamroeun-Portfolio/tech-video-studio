import React from "react";
import { useTheme } from "../../config/ThemeContext";
import { priceText, ProductArt, PRODUCTS, SHOP_NAME } from "./products";

/** How far each part of one product card has been built (0 → 1). */
export type CardParts = { frame: number; name: number; price: number; image: number; button: number };

export const FULL_CARD: CardParts = { frame: 1, name: 1, price: 1, image: 1, button: 1 };
export const EMPTY_CARD: CardParts = { frame: 0, name: 0, price: 0, image: 0, button: 0 };

export type ShopPageProps = {
  /** Size of the page area in canvas px. The page is drawn at a design size and scaled to fit. */
  width: number;
  height: number;
  /** One entry per product. */
  cards?: readonly CardParts[];
  /** Shop header (logo + cart). 0 → 1. */
  header?: number;
  /** Per card: 0 = the button is visible but JavaScript is not attached yet, 1 = interactive. */
  interactive?: readonly number[];
  cartCount?: number;
  /** Index of the button that reads "Added". */
  added?: number;
  /** Narrow (list) layout, like a responsive site. Default: decided from the width. */
  narrow?: boolean;
};

export const GRID_DESIGN = { width: 780, height: 408 } as const;
export const LIST_DESIGN = { width: 400, height: 446 } as const;
export const isNarrow = (width: number) => width < 560;

/** Design-space centre of card `i`'s button in the grid layout (for cursors and sweeps). */
export const gridButtonCenter = (i: number) => ({ x: 20 + i * 253 + 117, y: 92 + 267 });

/** Map a design-space point of a grid page to canvas coordinates inside a page area. */
export const gridToCanvas = (page: { x: number; y: number; width: number; height: number }, p: { x: number; y: number }) => {
  const scale = Math.min(page.width / GRID_DESIGN.width, page.height / GRID_DESIGN.height);
  return {
    x: page.x + (page.width - GRID_DESIGN.width * scale) / 2 + p.x * scale,
    y: page.y + (page.height - GRID_DESIGN.height * scale) / 2 + p.y * scale,
    scale,
  };
};

const CartIcon: React.FC<{ color: string; size: number }> = ({ color, size }) => (
  <svg width={size} height={size} viewBox="0 0 32 32" fill="none" stroke={color} strokeWidth={2.6} strokeLinecap="round" strokeLinejoin="round" aria-hidden>
    <path d="M3 5h4l3 15h15l3-11H9" />
    <circle cx={12} cy={26} r={2} />
    <circle cx={23} cy={26} r={2} />
  </svg>
);

const AddButton: React.FC<{ ready: number; added: boolean; width: number; height: number; size: number }> = ({ ready, added, width, height, size }) => {
  const theme = useTheme();
  const c = theme.colors;
  const solid = ready >= 0.5;
  return (
    <div
      style={{
        width,
        height,
        borderRadius: 14,
        boxSizing: "border-box",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        fontFamily: theme.fonts.latin,
        fontSize: size,
        fontWeight: 700,
        whiteSpace: "nowrap",
        // Visible but not wired up: outlined and dashed. Interactive: solid emerald.
        background: added ? c.success : solid ? c.emerald : c.surface,
        color: added || solid ? c.surface : c.inkSoft,
        border: added || solid ? `3px solid ${added ? c.success : c.emerald}` : `3px dashed ${c.inkSoft}`,
      }}
    >
      {added ? "✓ Added" : "Add to Cart"}
    </div>
  );
};

const Header: React.FC<{ narrow: boolean; opacity: number; cartCount: number }> = ({ narrow, opacity, cartCount }) => {
  const theme = useTheme();
  const c = theme.colors;
  return (
    <div style={{ position: "absolute", left: narrow ? 14 : 20, right: narrow ? 14 : 20, top: 14, height: 62, opacity, display: "flex", alignItems: "center", justifyContent: "space-between", borderBottom: `2px solid ${c.line}` }}>
      <div style={{ fontFamily: theme.fonts.latin, fontSize: 32, fontWeight: 800, color: c.emeraldInk }}>{SHOP_NAME}</div>
      <div style={{ position: "relative", width: 52, height: 46, display: "flex", alignItems: "center", justifyContent: "center" }}>
        <CartIcon color={c.ink} size={36} />
        {cartCount > 0 ? (
          <div style={{ position: "absolute", right: -6, top: -6, minWidth: 30, height: 30, borderRadius: 15, background: c.amber, color: c.surface, fontFamily: theme.fonts.latin, fontSize: 22, fontWeight: 800, display: "flex", alignItems: "center", justifyContent: "center" }}>
            {cartCount}
          </div>
        ) : null}
      </div>
    </div>
  );
};

/** The shop's product page. The same component, products and prices serve every part of the lesson. */
export const ShopPage: React.FC<ShopPageProps> = ({ width, height, cards = [FULL_CARD, FULL_CARD, FULL_CARD], header = 1, interactive = [1, 1, 1], cartCount = 0, added, narrow: narrowProp }) => {
  const theme = useTheme();
  const c = theme.colors;
  const narrow = narrowProp ?? isNarrow(width);
  const design = narrow ? LIST_DESIGN : GRID_DESIGN;
  const scale = Math.max(0, Math.min(width / design.width, height / design.height));
  const reveal = (v: number): React.CSSProperties => ({ opacity: v, translate: `0px ${(1 - v) * 10}px` });

  return (
    <div style={{ position: "absolute", left: (width - design.width * scale) / 2, top: (height - design.height * scale) / 2, width: design.width, height: design.height, transformOrigin: "0 0", scale: String(scale) }}>
      <Header narrow={narrow} opacity={header} cartCount={cartCount} />
      {PRODUCTS.map((p, i) => {
        const parts = cards[i] ?? EMPTY_CARD;
        if (parts.frame <= 0.001) {
          return null;
        }
        const name = <div style={{ ...reveal(parts.name), fontFamily: theme.fonts.latin, fontSize: narrow ? 28 : 31, fontWeight: 700, color: c.ink, whiteSpace: "nowrap" }}>{p.name}</div>;
        const price = <div style={{ ...reveal(parts.price), fontFamily: theme.fonts.latin, fontSize: narrow ? 30 : 34, fontWeight: 800, color: c.emeraldInk }}>{priceText(p)}</div>;
        const art = (size: number) => (
          <div style={{ width: "100%", height: "100%", borderRadius: 14, background: c.backgroundAlt, display: "flex", alignItems: "center", justifyContent: "center" }}>
            <div style={reveal(parts.image)}>
              <ProductArt kind={p.kind} size={size} />
            </div>
          </div>
        );
        const button = (w: number, h: number, size: number) => (
          <div style={reveal(parts.button)}>
            <AddButton ready={interactive[i] ?? 0} added={added === i} width={w} height={h} size={size} />
          </div>
        );
        const card: React.CSSProperties = { position: "absolute", boxSizing: "border-box", borderRadius: 20, border: `2px solid ${c.line}`, background: c.surface, opacity: parts.frame };
        return narrow ? (
          <div key={p.kind} style={{ ...card, left: 14, top: 90 + i * 118, width: 372, height: 108 }}>
            <div style={{ position: "absolute", left: 10, top: 10, width: 84, height: 84 }}>{art(70)}</div>
            <div style={{ position: "absolute", left: 108, top: 8 }}>{name}</div>
            <div style={{ position: "absolute", left: 108, top: 54 }}>{price}</div>
            <div style={{ position: "absolute", right: 10, top: 54 }}>{button(150, 42, 21)}</div>
          </div>
        ) : (
          <div key={p.kind} style={{ ...card, left: 20 + i * 253, top: 92, width: 234, height: 300 }}>
            <div style={{ position: "absolute", left: 12, top: 12, width: 206, height: 140 }}>{art(128)}</div>
            <div style={{ position: "absolute", left: 16, top: 160 }}>{name}</div>
            <div style={{ position: "absolute", left: 16, top: 198 }}>{price}</div>
            <div style={{ position: "absolute", left: 12, top: 241 }}>{button(206, 48, 25)}</div>
          </div>
        );
      })}
    </div>
  );
};
