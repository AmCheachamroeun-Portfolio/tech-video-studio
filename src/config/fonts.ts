import { loadFont } from "@remotion/fonts";
import { cancelRender, continueRender, delayRender, staticFile } from "remotion";

type FontFile = Parameters<typeof loadFont>[0];

/** Unicode ranges taken from the Fontsource CSS so each file only serves its own script. */
const KHMER_RANGE = "U+1780-17FF,U+19E0-19FF,U+200C-200D,U+25CC";
const LATIN_RANGE =
  "U+0000-00FF,U+0131,U+0152-0153,U+02BB-02BC,U+02C6,U+02DA,U+02DC,U+0304,U+0308,U+0329,U+2000-206F,U+20AC,U+2122,U+2191,U+2193,U+2212,U+2215,U+FEFF,U+FFFD";

export const FONT_FILES: FontFile[] = [
  {
    family: "Inter",
    url: staticFile("fonts/Inter-Variable-latin.woff2"),
    weight: "100 900",
    unicodeRange: LATIN_RANGE,
  },
  {
    family: "Kantumruy Pro",
    url: staticFile("fonts/KantumruyPro-Variable-latin.woff2"),
    weight: "100 700",
    unicodeRange: LATIN_RANGE,
  },
  {
    family: "Kantumruy Pro",
    url: staticFile("fonts/KantumruyPro-Variable-khmer.woff2"),
    weight: "100 700",
    unicodeRange: KHMER_RANGE,
  },
  {
    family: "JetBrains Mono",
    url: staticFile("fonts/JetBrainsMono-Variable-latin.woff2"),
    weight: "100 800",
    unicodeRange: LATIN_RANGE,
  },
];

let fontsPromise: Promise<void> | null = null;

/**
 * Loads every bundled font once. Rendering waits for it through `delayRender`,
 * so no frame is captured with a fallback font.
 */
export const loadStudioFonts = (): Promise<void> => {
  if (fontsPromise) {
    return fontsPromise;
  }

  const handle = delayRender("Loading Tech Video Studio fonts");
  fontsPromise = Promise.all(
    FONT_FILES.map((file) => loadFont({ display: "block", ...file })),
  )
    .then(() => document.fonts.ready)
    .then(() => {
      continueRender(handle);
    })
    .catch((err) => {
      cancelRender(err);
    });

  return fontsPromise;
};
