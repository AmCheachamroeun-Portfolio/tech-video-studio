export type AccentName = "blue" | "teal" | "orange" | "ink";

export type Theme = {
  name: string;
  colors: {
    /** Main canvas colour (off-white). */
    background: string;
    /** Slightly darker panel colour. */
    backgroundAlt: string;
    /** Card / object surface. */
    surface: string;
    /** Primary text (deep charcoal). */
    ink: string;
    /** Secondary text. */
    inkSoft: string;
    /** Hairlines and borders. */
    line: string;
    blue: string;
    teal: string;
    orange: string;
    success: string;
    error: string;
    /** Tinted fills for each accent (about 10% strength). */
    blueTint: string;
    tealTint: string;
    orangeTint: string;
    inkTint: string;
  };
  fonts: {
    /** English-first stack. Khmer glyphs fall back to Kantumruy Pro per glyph. */
    latin: string;
    /** Khmer-first stack. Latin glyphs fall back to Inter. */
    khmer: string;
    mono: string;
  };
};
