import type { Theme } from "../types/theme";

export const lightTheme: Theme = {
  name: "light",
  colors: {
    background: "#FAF9F6",
    backgroundAlt: "#F1EFE9",
    surface: "#FFFFFF",
    ink: "#1B1F24",
    inkSoft: "#5A6472",
    line: "#DAD6CC",
    blue: "#2563EB",
    teal: "#0E9F8E",
    orange: "#EE7B1C",
    success: "#0E9F8E",
    error: "#D93F4A",
    blueTint: "#E8EFFD",
    tealTint: "#E1F4F1",
    orangeTint: "#FCEBDB",
    inkTint: "#ECEAE4",
  },
  fonts: {
    latin: '"Inter", "Kantumruy Pro", system-ui, sans-serif',
    khmer: '"Kantumruy Pro", "Inter", system-ui, sans-serif',
    mono: '"JetBrains Mono", ui-monospace, Menlo, Consolas, monospace',
  },
};

export const defaultTheme = lightTheme;
