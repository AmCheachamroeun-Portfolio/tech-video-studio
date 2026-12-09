import React from "react";
import { Composition, Folder } from "remotion";
import { loadStudioFonts } from "./config/fonts";
import { demoConfig } from "./compositions/demo/config";
import { TechStudioDemo } from "./compositions/demo/TechStudioDemo";
import { calculateTechVideoMetadata } from "./lib/metadata";

// Fonts are bundled in public/fonts. Rendering waits for them before the first frame.
void loadStudioFonts();

/**
 * One <Composition> per video. Add new videos next to the demo (see README: "Add a new video").
 * Duration, size and fps come from calculateTechVideoMetadata, which reads the video's config.
 */
export const RemotionRoot: React.FC = () => {
  return (
    <Folder name="Demos">
      <Composition
        id="TechStudioDemo"
        component={TechStudioDemo}
        width={1080}
        height={1920}
        fps={30}
        durationInFrames={450}
        defaultProps={{ config: demoConfig }}
        calculateMetadata={calculateTechVideoMetadata}
      />
    </Folder>
  );
};
