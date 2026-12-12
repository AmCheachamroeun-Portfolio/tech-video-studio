import { RedisExplained } from "./compositions/redis/RedisExplained";
import {
  redisConfig,
  calculateRedisMetadata,
} from "./compositions/redis/config";
import React from "react";
import { Composition, Folder } from "remotion";
import { loadStudioFonts } from "./config/fonts";
import { demoConfig } from "./compositions/demo/config";
import { TechStudioDemo } from "./compositions/demo/TechStudioDemo";
import { defaultPresenterKind } from "./config/presenters";
import { demoV2Config } from "./compositions/demoV2/config";
import { TechStudioDemoV2 } from "./compositions/demoV2/TechStudioDemoV2";
import { demoV3Config } from "./compositions/demoV3/config";
import { TechStudioDemoV3 } from "./compositions/demoV3/TechStudioDemoV3";
import { calculateTechVideoMetadata } from "./lib/metadata";
import { fixtureConfig } from "./compositions/narrationFixture/config";
import { NarrationFixture } from "./compositions/narrationFixture/NarrationFixture";
import { RenderSmoke } from "./compositions/RenderSmoke";
import { csrVsSsrConfig } from "./compositions/csrVsSsr/config";
import { CSRvsSSR } from "./compositions/csrVsSsr/CSRvsSSR";
import { calculateCsrVsSsrMetadata } from "./compositions/csrVsSsr/metadata";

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
      <Folder name="Production">
        {/* Video 001. Length, captions and timing come from the private narration (README, "CSR vs SSR"). */}
        <Composition
          id="CSRvsSSR"
          component={CSRvsSSR}
          width={1080}
          height={1920}
          fps={30}
          durationInFrames={6367}
          defaultProps={{ config: csrVsSsrConfig, showSafeArea: false, presenter: defaultPresenterKind }}
          calculateMetadata={calculateCsrVsSsrMetadata}
        />
        <Composition
          id="RedisExplained"
          component={RedisExplained}
          width={1080}
          height={1920}
          fps={30}
          durationInFrames={7421}
          defaultProps={{
            config: redisConfig,
            showSafeArea: false,
            presenter: defaultPresenterKind,
          }}
          calculateMetadata={calculateRedisMetadata}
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
          defaultProps={{ config: demoV2Config, showSafeArea: false, presenter: defaultPresenterKind }}
          calculateMetadata={calculateTechVideoMetadata}
        />
        {/* Narrated. Length comes from the private narration package (docs: README, "Demo V3"). */}
        <Composition
          id="TechStudioDemoV3"
          component={TechStudioDemoV3}
          width={1080}
          height={1920}
          fps={30}
          durationInFrames={600}
          defaultProps={{ config: demoV3Config, showSafeArea: false, presenter: defaultPresenterKind }}
          calculateMetadata={calculateTechVideoMetadata}
        />
      </Folder>
      <Folder name="Fixtures">
        {/* SYNTHETIC test video for the narration pipeline: needs `npm run narration:fixture` first. */}
        <Composition
          id="NarrationFixture"
          component={NarrationFixture}
          width={1080}
          height={1920}
          fps={30}
          durationInFrames={690}
          defaultProps={{ config: fixtureConfig, showSafeArea: false, presenter: defaultPresenterKind }}
          calculateMetadata={calculateTechVideoMetadata}
        />
      </Folder>
    </>
  );
};
