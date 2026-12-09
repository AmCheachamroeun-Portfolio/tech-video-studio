import type { CalculateMetadataFunction } from "remotion";
import type { TechVideoProps } from "../types/video";
import { resolveVideo } from "./resolve";

/**
 * Shared `calculateMetadata` for every TechVideo composition.
 * It measures the real audio, loads manifests and subtitles, then sets the composition
 * duration from them. With no narration the duration comes from the scene definitions.
 */
export const calculateTechVideoMetadata: CalculateMetadataFunction<TechVideoProps> = async ({ props }) => {
  const resolved = await resolveVideo(props.config);
  for (const warning of resolved.warnings) {
    console.warn(`[${props.config.id}] ${warning}`);
  }
  return {
    durationInFrames: resolved.durationInFrames,
    fps: props.config.fps,
    width: props.config.width,
    height: props.config.height,
    defaultOutName: props.config.outputFileName.replace(/\.mp4$/i, ""),
    props: { ...props, resolved },
  };
};
