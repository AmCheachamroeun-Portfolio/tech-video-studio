import React from "react";
import { Composition, Folder } from "remotion";
import { loadStudioFonts } from "./config/fonts";
import { demoConfig } from "./compositions/demo/config";
import { TechStudioDemo } from "./compositions/demo/TechStudioDemo";
import { demoV2Config } from "./compositions/demoV2/config";
import { TechStudioDemoV2 } from "./compositions/demoV2/TechStudioDemoV2";
import { calculateTechVideoMetadata } from "./lib/metadata";
import { RenderSmoke } from "./compositions/RenderSmoke";

// Fonts are bundled in public/fonts. Rendering waits for them before the first frame.
void loadStudioFonts();

/**
 * One <Composition> per video. Add new videos next to the demo (see README: "Add a new video").
 * Duration, size and fps come from calculateTechVideoMetadata, which reads the video's config.
 */
export const RemotionRoot: React.FC = () => {
  return (
    <>
      <Folder name="Diagnostics">
        {/* One plain div: if this fails to render, the problem is the browser, not the video code. */}
        <Composition
          id="RenderSmoke"
          component={RenderSmoke}
          width={320}
          height={240}
          fps={30}
          durationInFrames={10}
        />
      </Folder>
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
        <Composition
          id="TechStudioDemoV2"
          component={TechStudioDemoV2}
          width={1080}
          height={1920}
          fps={30}
          durationInFrames={1320}
          defaultProps={{ config: demoV2Config, showSafeArea: false }}
          calculateMetadata={calculateTechVideoMetadata}
        />
      </Folder>
    </>
  );
};
