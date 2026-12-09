import type { Theme } from "../types/theme";

const fonts: Theme["fonts"] = {
  latin: '"Inter", "Kantumruy Pro", system-ui, sans-serif',
  khmer: '"Kantumruy Pro", "Inter", system-ui, sans-serif',
  mono: '"JetBrains Mono", ui-monospace, Menlo, Consolas, monospace',
};

/**
 * Mint & Emerald: the signature theme. Fresh mint canvas, near-white centre, emerald primary,
 * amber only for highlights and warnings. `blue` is a muted steel used for outgoing requests.
 * `teal` maps to a lighter emerald so legacy components stay on-palette.
 */
export const mintEmeraldTheme: Theme = {
  name: "mint-emerald",
  backdrop: "grid",
  colors: {
    background: "#F1FAF6",
    backgroundAlt: "#E6F4EE",
    backgroundNear: "#FCFDFB",
    grid: "#C5E4D7",
    glow: "#C5EFDC",
    surface: "#FFFFFF",
    ink: "#17372E",
    inkSoft: "#59776B",
    line: "#CBE3D8",
    blue: "#2F7A9E",
    teal: "#0E9B83",
    orange: "#D97706",
    emerald: "#07876D",
    emeraldInk: "#05705B",
    amber: "#D97706",
    amberInk: "#B45309",
    success: "#059669",
    error: "#CF4B3F",
    blueTint: "#E3F0F6",
    tealTint: "#DDF4EC",
    orangeTint: "#FCEFD8",
    inkTint: "#E3EFE9",
    emeraldTint: "#DAF3EA",
    amberTint: "#FCEFD8",
    shadow: "23,55,46",
  },
  fonts,
};

/** The original off-white / blue theme. Kept so TechStudioDemo (V1) can still be compared with V2. */
export const lightTheme: Theme = {
  name: "light",
  backdrop: "dots",
  colors: {
    background: "#FAF9F6",
    backgroundAlt: "#F1EFE9",
    backgroundNear: "#FAF9F6",
    grid: "#DAD6CC",
    glow: "#FAF9F6",
    surface: "#FFFFFF",
    ink: "#1B1F24",
    inkSoft: "#5A6472",
    line: "#DAD6CC",
    blue: "#2563EB",
    teal: "#0E9F8E",
    orange: "#EE7B1C",
    emerald: "#0E9F8E",
    emeraldInk: "#0B7A6D",
    amber: "#EE7B1C",
    amberInk: "#B85A0C",
    success: "#0E9F8E",
    error: "#D93F4A",
    blueTint: "#E8EFFD",
    tealTint: "#E1F4F1",
    orangeTint: "#FCEBDB",
    inkTint: "#ECEAE4",
    emeraldTint: "#E1F4F1",
    amberTint: "#FCEBDB",
    shadow: "27,31,36",
  },
  fonts,
};

/** Registry for future themes: add one here and select it with `config.theme`. */
export const themes = { "mint-emerald": mintEmeraldTheme, light: lightTheme } as const;

export const defaultTheme = mintEmeraldTheme;
