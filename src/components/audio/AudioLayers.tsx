import { Audio } from "@remotion/media";
import React from "react";
import { Sequence, staticFile, useCurrentFrame, useRemotionEnvironment, useVideoConfig } from "remotion";
import { useTheme } from "../../config/ThemeContext";
import { progress } from "../../lib/animation";
import { msToFrames } from "../../lib/frames";
import { secondsToFrames } from "../../lib/timing";
import type { ResolvedVideo, TechVideoProps, VideoConfig } from "../../types/video";
import { Txt } from "../typography/Txt";

/** Complete narration track. Renders nothing while the file is missing. */
export const NarrationTrack: React.FC<{ config: VideoConfig; resolved: ResolvedVideo }> = ({
  config,
  resolved,
}) => {
  const { fps } = useVideoConfig();
  const pkg = resolved.narration;
  if (pkg) {
    // Package mode: the audio starts after the visual intro; its length is never changed.
    if (!pkg.audioAvailable || !pkg.audioSrc) {
      return null;
    }
    return (
      <Sequence from={msToFrames(pkg.introMs, fps)} layout="none" name="Narration">
        <Audio src={staticFile(pkg.audioSrc)} volume={config.narration?.volume ?? 1} />
      </Sequence>
    );
  }
  const file = config.narration?.file;
  if (!file || resolved.narrationDurationSec === undefined) {
    return null;
  }
  return <Audio name="Narration" src={staticFile(file)} volume={config.narration?.volume ?? 1} />;
};

/** Scene-specific narration clips, each placed at its scene start (plus the scene's lead-in). */
export const SceneAudio: React.FC<{ config: VideoConfig; resolved: ResolvedVideo }> = ({
  config,
  resolved,
}) => {
  const { fps } = useVideoConfig();
  return (
    <>
      {resolved.scenes.map((scene) => {
        if (!scene.audioFile || scene.audioDurationSec === undefined) {
          return null;
        }
        const from = scene.fromFrame + secondsToFrames(scene.padStartSec ?? 0.2, fps);
        return (
          <Sequence key={scene.id} from={from} durationInFrames={Math.ceil(scene.audioDurationSec * fps) + 1} layout="none" name={`Audio: ${scene.name}`}>
            <Audio src={staticFile(scene.audioFile)} volume={config.narration?.volume ?? 1} />
          </Sequence>
        );
      })}
    </>
  );
};

const MUSIC_DEFAULT_VOLUME = 0.12;
const DUCK_FACTOR = 0.4;

/** Optional background music: fades in and out, ducks under narration, loops. Quiet by default. */
export const BackgroundMusic: React.FC<{ config: VideoConfig; resolved: ResolvedVideo }> = ({
  config,
  resolved,
}) => {
  const frame = useCurrentFrame();
  const { fps, durationInFrames } = useVideoConfig();
  const music = config.music;
  if (!music || !resolved.musicAvailable) {
    return null;
  }
  const base = Math.min(music.volume ?? MUSIC_DEFAULT_VOLUME, 0.35);
  const narrated = resolved.narrationDurationSec !== undefined || resolved.scenes.some((s) => s.audioDurationSec !== undefined);
  const duck = music.duckUnderNarration !== false && narrated ? DUCK_FACTOR : 1;
  const fadeIn = progress(frame, 0, (music.fadeInSec ?? 1) * fps);
  const fadeOut = 1 - progress(frame, durationInFrames - (music.fadeOutSec ?? 1.5) * fps, (music.fadeOutSec ?? 1.5) * fps);
  return <Audio name="Background music" src={staticFile(music.file)} loop={music.loop ?? true} volume={base * duck * fadeIn * fadeOut} />;
};

/** Optional sound effects at fixed times. Missing files are skipped. */
export const SoundEffects: React.FC<{ config: VideoConfig; resolved: ResolvedVideo }> = ({
  config,
  resolved,
}) => {
  const { fps } = useVideoConfig();
  return (
    <>
      {(config.soundEffects ?? []).map((fx, i) =>
        resolved.soundEffectsAvailable[i] ? (
          <Sequence key={`${fx.file}-${i}`} from={secondsToFrames(fx.atSec, fps)} layout="none" name={`SFX ${i + 1}`}>
            <Audio src={staticFile(fx.file)} volume={Math.min(fx.volume ?? 0.3, 0.5)} />
          </Sequence>
        ) : null,
      )}
    </>
  );
};

/** All audio layers for a video. */
export const AudioLayers: React.FC<TechVideoProps & { resolved: ResolvedVideo }> = ({ config, resolved }) => (
  <>
    <NarrationTrack config={config} resolved={resolved} />
    <SceneAudio config={config} resolved={resolved} />
    <BackgroundMusic config={config} resolved={resolved} />
    <SoundEffects config={config} resolved={resolved} />
  </>
);

/** Studio-only note shown while narration is missing. It never appears in a render. */
export const AudioStatusBadge: React.FC<{ resolved: ResolvedVideo }> = ({ resolved }) => {
  const env = useRemotionEnvironment();
  const theme = useTheme();
  if (env.isRendering || resolved.audioStatus !== "awaiting") {
    return null;
  }
  const estimated = resolved.scenes.some((s) => s.timingSource === "estimated");
  return (
    <div
      style={{
        position: "absolute",
        top: 24,
        left: 24,
        padding: "10px 22px",
        borderRadius: 14,
        background: theme.colors.orangeTint,
        border: `3px solid ${theme.colors.orange}`,
      }}
    >
      <Txt size={30} weight={700} mono color={theme.colors.orange}>
        {`AWAITING AUDIO · silent preview${estimated ? " · estimated timing" : ""}`}
      </Txt>
    </div>
  );
};
