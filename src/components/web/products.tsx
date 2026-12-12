import React from "react";
import { useTheme } from "../../config/ThemeContext";

/** The one practical example used across the whole lesson: the same shop, products and prices. */
export type ProductKind = "laptop" | "phone" | "headphone";
export type Product = { kind: ProductKind; name: string; price: number };

export const PRODUCTS: readonly Product[] = [
  { kind: "laptop", name: "Laptop 14", price: 899 },
  { kind: "phone", name: "Phone 5G", price: 599 },
  { kind: "headphone", name: "Headphone", price: 129 },
];

export const SHOP_NAME = "MyShop";
export const SHOP_URL = "myshop.example/products";
export const priceText = (p: Product) => `$${p.price}`;

/** Original flat product illustrations (drawn in code: no external images, nothing to download). */
export const ProductArt: React.FC<{ kind: ProductKind; size: number }> = ({ kind, size }) => {
  const c = useTheme().colors;
  return (
    <svg width={size} height={size} viewBox="0 0 100 100" aria-hidden>
      {kind === "laptop" ? (
        <g>
          <rect x={18} y={22} width={64} height={44} rx={5} fill={c.ink} />
          <rect x={22} y={26} width={56} height={36} rx={2} fill={c.blueTint} />
          <path d="M22 55 L40 40 L52 50 L62 42 L78 55 L78 62 L22 62 Z" fill={c.teal} opacity={0.55} />
          <path d="M8 70 H92 L86 78 H14 Z" fill={c.inkSoft} />
          <rect x={41} y={70} width={18} height={3} rx={1.5} fill={c.surface} />
        </g>
      ) : kind === "phone" ? (
        <g>
          <rect x={31} y={10} width={38} height={80} rx={9} fill={c.ink} />
          <rect x={35} y={15} width={30} height={70} rx={5} fill={c.emeraldTint} />
          <circle cx={50} cy={20} r={2.4} fill={c.ink} />
          <circle cx={50} cy={50} r={11} fill={c.emerald} opacity={0.65} />
          <circle cx={55} cy={45} r={7} fill={c.amber} opacity={0.7} />
        </g>
      ) : (
        <g>
          <path d="M22 60 V48 C22 30 34 18 50 18 C66 18 78 30 78 48 V60" fill="none" stroke={c.ink} strokeWidth={7} strokeLinecap="round" />
          <rect x={14} y={52} width={20} height={32} rx={9} fill={c.emerald} />
          <rect x={66} y={52} width={20} height={32} rx={9} fill={c.emerald} />
          <rect x={30} y={57} width={7} height={22} rx={3.5} fill={c.ink} />
          <rect x={63} y={57} width={7} height={22} rx={3.5} fill={c.ink} />
        </g>
      )}
    </svg>
  );
};
