import type { CalculateMetadataFunction } from "remotion";
import { fetchStaticText } from "../../lib/audio";
import { calculateTechVideoMetadata } from "../../lib/metadata";
import type { TechVideoProps } from "../../types/video";
import { CaptionPagesDoc, pagesToCues } from "./captionPages";
import { CAPTION_PAGES_FILE } from "./config";

/** The shared narration-driven metadata, plus the pause-aligned caption pages when they exist. */
export const calculateCsrVsSsrMetadata: CalculateMetadataFunction<TechVideoProps> = async (options) => {
  const base = await calculateTechVideoMetadata(options);
  const resolved = base.props?.resolved;
  if (!resolved?.narration) {
    return base;
  }
  const text = await fetchStaticText(CAPTION_PAGES_FILE);
  if (text === null) {
    console.warn("[csr-vs-ssr] No caption-pages.json: showing one caption per narration block. Run: npm run captions:csr");
    return base;
  }
  const cues = pagesToCues(resolved.cues, JSON.parse(text) as CaptionPagesDoc, resolved.narration.introMs);
  return { ...base, props: { ...options.props, resolved: { ...resolved, cues } } };
};
