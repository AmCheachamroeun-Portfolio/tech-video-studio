import { PORTRAIT } from "../../config/formats";
import { CAPTION_LINE, EXPLAINER_BANDS, EXPLAINER_SAFE_AREA, stageBottom } from "../../config/spacing";
import { mintEmeraldTheme } from "../../config/theme";
import type { VideoConfig } from "../../types/video";

/**
 * Production video 001 — "Client-Side Rendering vs Server-Side Rendering".
 *
 * The narration package drives everything: length, captions and the timing anchors. Nothing here
 * stores a timestamp. The package is private (cloned voice) and git-ignored:
 *
 *   npm run narration:import -- narration/csr-vs-ssr-v2.zip --out public/private
 *   npm run captions:csr      (splits long captions at real silences in the audio)
 *
 * The six scenes below match the package's sceneIds and are synchronisation metadata only: the
 * picture is one continuous stage (see stage/), with no per-scene slides or navigation.
 */
export const NARRATION_FOLDER = "private/csr-vs-ssr-v2";
export const CAPTION_PAGES_FILE = `${NARRATION_FOLDER}/caption-pages.json`;
export const SECTION_IDS = ["hook", "client-side-rendering", "server-side-rendering", "key-differences", "when-to-use", "key-takeaway"] as const;

/** Silent-preview lengths, used only when the private narration is missing. */
const PREVIEW_SECONDS = [15, 45, 51, 46, 39, 22];

export const csrVsSsrConfig: VideoConfig = {
  id: "csr-vs-ssr",
  title: "Client-Side Rendering vs Server-Side Rendering",
  description: "Khmer explainer with English technical terms: where the initial content of a web page is built.",
  width: PORTRAIT.width,
  height: PORTRAIT.height,
  fps: PORTRAIT.fps,
  theme: mintEmeraldTheme,
  outputFileName: "csr-vs-ssr-v2.mp4",
  /** Production rule: no progress bar, chapter or scene indicator of any kind. */
  showProgress: false,
  narration: { package: NARRATION_FOLDER, introSec: 0, tailSec: 1.2 },
  defaultTransition: { kind: "none" },
  scenes: SECTION_IDS.map((id, i) => ({ id, name: id, type: "stage", durationSec: PREVIEW_SECONDS[i], transitionOut: { kind: "none" as const } })),
  /** Turn on `showSafeArea` in the Studio props panel to see these. */
  guide: {
    safeArea: EXPLAINER_SAFE_AREA,
    zones: [
      { label: "title", color: "217,119,6", rect: { x: 72, y: EXPLAINER_BANDS.titleTop, width: 880, height: EXPLAINER_BANDS.titleBottom - EXPLAINER_BANDS.titleTop } },
      { label: "stage", color: "7,135,109", rect: { x: 72, y: EXPLAINER_BANDS.stageTop, width: 880, height: stageBottom(3) - EXPLAINER_BANDS.stageTop } },
      { label: "captions (3 lines)", color: "207,75,63", rect: { x: 72, y: EXPLAINER_BANDS.captionBottom - 3 * CAPTION_LINE, width: 880, height: 3 * CAPTION_LINE } },
    ],
  },
  captions: {
    language: "mixed",
    variant: "plain",
    fontSize: 46,
    /** Semibold sentence, heavier emerald terms. */
    weight: 600,
    /** Fixed bottom edge (y = 1620); lines grow upward into the caption region. */
    bottom: EXPLAINER_SAFE_AREA.bottom,
    keepKeywordsTogether: true,
    keywords: [
      "Client-Side Rendering", "Server-Side Rendering", "CSR", "SSR", "Browser", "Server", "JavaScript", "HTML",
      "API Request", "Data", "Hydration", "Performance", "SEO", "Search Engine", "Next.js", "Nuxt",
      "Product Page", "Shopping Cart", "Add to Cart",
    ],
  },
};
