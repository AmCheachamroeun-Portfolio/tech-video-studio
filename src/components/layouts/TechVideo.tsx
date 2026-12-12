import { linearTiming, TransitionSeries } from "@remotion/transitions";
import { fade } from "@remotion/transitions/fade";
import { slide } from "@remotion/transitions/slide";
import { wipe } from "@remotion/transitions/wipe";
import React, { useMemo } from "react";
import { AbsoluteFill } from "remotion";
import { ThemeProvider } from "../../config/ThemeContext";
import { resolveVideoSync } from "../../lib/resolve";
import type {
  ResolvedScene,
  SceneRegistry,
  TechVideoProps,
  TransitionKind,
} from "../../types/video";
import { NarrationProvider, SceneFrameProvider } from "../narration/NarrationContext";
import { AudioLayers, AudioStatusBadge } from "../audio/AudioLayers";
import { SubtitleOverlay } from "../captions/SubtitleOverlay";
import { Background } from "./Background";
import { ProgressIndicator } from "./Closing";
import { SafeAreaGuide } from "./SafeArea";

const renderTransition = (kind: TransitionKind, frames: number, key: string) => {
  const timing = linearTiming({ durationInFrames: frames });
  switch (kind) {
    case "slide-up":
      return <TransitionSeries.Transition key={key} presentation={slide({ direction: "from-bottom" })} timing={timing} />;
    case "slide-left":
      return <TransitionSeries.Transition key={key} presentation={slide({ direction: "from-right" })} timing={timing} />;
    case "slide-right":
      return <TransitionSeries.Transition key={key} presentation={slide({ direction: "from-left" })} timing={timing} />;
    case "wipe":
      return <TransitionSeries.Transition key={key} presentation={wipe({ direction: "from-left" })} timing={timing} />;
    default:
      return <TransitionSeries.Transition key={key} presentation={fade()} timing={timing} />;
  }
};

const MissingScene: React.FC<{ type: string }> = ({ type }) => (
  <AbsoluteFill style={{ alignItems: "center", justifyContent: "center", fontSize: 44, color: "#D93F4A" }}>
    {`Unknown scene type "${type}"`}
  </AbsoluteFill>
);

export type TechVideoComponentProps = TechVideoProps & {
  registry: SceneRegistry;
  /** Optional layer drawn above scenes and below captions (e.g. a presenter). */
  overlay?: React.ReactNode;
};

/**
 * Generic video engine. A video is a typed `VideoConfig` plus a registry mapping scene
 * `type` strings to React components. This component lays scenes out with TransitionSeries
 * from the resolved (audio-driven) timing and adds background, subtitles, progress and audio.
 */
export const TechVideo: React.FC<TechVideoComponentProps> = ({
  config,
  resolved: resolvedProp,
  registry,
  overlay,
  showSafeArea = false,
}) => {
  const resolved = useMemo(() => resolvedProp ?? resolveVideoSync(config), [resolvedProp, config]);
  const { scenes } = resolved;

  const items: React.ReactNode[] = [];
  scenes.forEach((scene: ResolvedScene, i) => {
    const Scene = registry[scene.type];
    items.push(
      <TransitionSeries.Sequence key={`s-${scene.id}`} name={scene.name} durationInFrames={scene.sequenceFrames}>
        <SceneFrameProvider fromFrame={scene.fromFrame}>
          {Scene ? <Scene scene={scene} config={config} /> : <MissingScene type={scene.type} />}
        </SceneFrameProvider>
      </TransitionSeries.Sequence>,
    );
    if (i < scenes.length - 1 && scene.transitionFrames > 0) {
      const kind = (scene.transitionOut ?? config.defaultTransition ?? { kind: "fade" as const }).kind;
      items.push(renderTransition(kind, scene.transitionFrames, `t-${scene.id}`));
    }
  });

  return (
    <ThemeProvider theme={config.theme}>
      <NarrationProvider timeline={resolved.narration} events={config.narration?.events}>
      <AbsoluteFill>
        <Background />
        <TransitionSeries>{items}</TransitionSeries>
        {overlay}
        {config.showProgress ? <ProgressIndicator scenes={scenes} /> : null}
        {resolved.cues.length > 0 ? (
          <SubtitleOverlay
            cues={resolved.cues}
            keywords={config.captions?.keywords}
            language={config.captions?.language}
            variant={config.captions?.variant}
            wordHighlight={config.captions?.wordHighlight}
            fontSize={config.captions?.fontSize}
            weight={config.captions?.weight}
            bottom={config.captions?.bottom}
            maxWidth={config.captions?.maxWidth}
            keepKeywordsTogether={config.captions?.keepKeywordsTogether}
          />
        ) : null}
        <SafeAreaGuide enabled={showSafeArea} guide={config.guide} />
        <AudioStatusBadge resolved={resolved} />
        <AudioLayers config={config} resolved={resolved} />
      </AbsoluteFill>
      </NarrationProvider>
    </ThemeProvider>
  );
};
