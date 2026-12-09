/**
 * Accent names used by every component. `emerald` and `amber` are the semantic names for the
 * signature palette (primary and highlight); `blue`, `teal`, `orange` stay for backwards compatibility.
 */
export type AccentName = "blue" | "teal" | "orange" | "ink" | "emerald" | "amber";

/** How the background draws its engineering pattern. */
export type BackdropStyle = "dots" | "grid" | "perspective";

export type Theme = {
  name: string;
  colors: {
    /** Main canvas colour (off-white). */
    background: string;
    /** Slightly darker panel colour. */
    backgroundAlt: string;
    /** Near-white colour of the calm central area of the canvas. */
    backgroundNear: string;
    /** Grid line colour. */
    grid: string;
    /** Soft ambient lighting colour. */
    glow: string;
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
    /** Primary brand colour. */
    emerald: string;
    /** Darker emerald with 4.5:1+ contrast for small text on light backgrounds. */
    emeraldInk: string;
    /** Warning / highlight colour. */
    amber: string;
    /** Darker amber with 4.5:1+ contrast for small text on light backgrounds. */
    amberInk: string;
    success: string;
    error: string;
    /** Tinted fills for each accent (about 10% strength). */
    blueTint: string;
    tealTint: string;
    orangeTint: string;
    inkTint: string;
    emeraldTint: string;
    amberTint: string;
    /** RGB triplet (no alpha) used for soft shadows, e.g. "23,55,46". */
    shadow: string;
  };
  /** Pattern drawn on the canvas. */
  backdrop: BackdropStyle;
  fonts: {
    /** English-first stack. Khmer glyphs fall back to Kantumruy Pro per glyph. */
    latin: string;
    /** Khmer-first stack. Latin glyphs fall back to Inter. */
    khmer: string;
    mono: string;
  };
};
