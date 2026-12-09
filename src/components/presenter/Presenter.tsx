import React from "react";
import { Img, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { Point, easings, progress, settle } from "../../lib/animation";
import { STAGE } from "../../lib/layout";
import { Character } from "./Character";
import { POSE_NAMES, PoseKeyframe, PoseName, resolvePose } from "./poses";

/** Where the presenter's pictures come from. */
export type PresenterAssets =
  | { kind: "svg" }
  | {
      kind: "images";
      /** Folder inside `public/`, e.g. "presenters/roeun". Files are `<dir>/<pose>.<ext>`. */
      dir: string;
      ext?: "png" | "webp";
      /** Poses you actually have. Others fall back to `neutral`. Defaults to all ten. */
      availablePoses?: PoseName[];
      /** Intrinsic size of your images, used to keep the aspect ratio. Default 1200×1100. */
      size?: { width: number; height: number };
    };

export type PresenterProps = {
  /** Pose changes over time. Frames are relative to the parent Sequence (or the composition). */
  timeline: PoseKeyframe[];
  side?: "left" | "right";
  /** 1 = a 275 px tall bust that fits the presenter band. */
  scale?: number;
  /** Bottom-centre of the presenter in canvas px. Defaults to the corner of the presenter band. */
  anchor?: Point;
  /** Extra offset in px. */
  offset?: Point;
  visible?: boolean;
  /** Entrance start frame and exit start frame. */
  enterAt?: number;
  exitAt?: number;
  /** Subtle breathing and sway. */
  idle?: boolean;
  assets?: PresenterAssets;
};

const BASE_HEIGHT = STAGE.presenter.height;
const BASE_WIDTH = (BASE_HEIGHT * 400) / 360;
const CROSSFADE = 8;

/** Default bottom-centre anchor for each corner, kept inside the platform-safe width. */
export const presenterAnchor = (side: "left" | "right", scale = 1): Point => ({
  x: side === "left" ? STAGE.presenter.x + (BASE_WIDTH * scale) / 2 : STAGE.presenter.x + STAGE.presenter.width - (BASE_WIDTH * scale) / 2,
  y: STAGE.presenter.y + STAGE.presenter.height,
});

/**
 * On-screen presenter. Poses come from a timeline, so reactions follow scene timing (and later
 * narration timing) rather than lip sync. Everything is a pure function of the frame.
 * It sits in its own band between the stage and the captions, so it never covers either.
 */
export const Presenter: React.FC<PresenterProps> = ({
  timeline,
  side = "left",
  scale = 1,
  anchor,
  offset = { x: 0, y: 0 },
  visible = true,
  enterAt = 0,
  exitAt,
  idle = true,
  assets = { kind: "svg" },
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  if (!visible) {
    return null;
  }
  const a = anchor ?? presenterAnchor(side, scale);
  const enter = settle(frame, fps, enterAt, 22);
  const out = exitAt === undefined ? 0 : progress(frame, exitAt, 16, easings.exit);
  const opacity = Math.min(1, enter * 1.6) * (1 - out);
  if (opacity <= 0.001) {
    return null;
  }
  const { pose, previous, sinceChange } = resolvePose(timeline, frame, a);
  const mix = progress(sinceChange, 0, CROSSFADE, easings.smooth);
  const changing = previous !== pose && sinceChange < CROSSFADE;
  const width = BASE_WIDTH * scale;
  const height = BASE_HEIGHT * scale;
  const breathe = idle ? Math.sin(frame / 26) * 3 : 0;
  const sway = idle ? Math.sin(frame / 52) * 0.7 : 0;
  const rise = (1 - enter) * 120 + out * 120;

  const picture = (p: PoseName, key: string, alpha: number) => {
    if (assets.kind === "svg") {
      return (
        <div key={key} style={{ position: "absolute", inset: 0, opacity: alpha }}>
          <Character pose={p} frame={frame} />
        </div>
      );
    }
    const have = assets.availablePoses ?? [...POSE_NAMES];
    const use = have.includes(p) ? p : "neutral";
    return (
      <Img
        key={key}
        src={staticFile(`${assets.dir}/${use}.${assets.ext ?? "png"}`)}
        style={{ position: "absolute", inset: 0, width: "100%", height: "100%", objectFit: "contain", objectPosition: "bottom", opacity: alpha }}
      />
    );
  };

  return (
    <div
      style={{
        position: "absolute",
        left: a.x - width / 2 + offset.x,
        top: a.y - height + offset.y,
        width,
        height,
        opacity,
        translate: `0px ${rise + breathe}px`,
        rotate: `${sway}deg`,
        transformOrigin: "50% 100%",
        // Soft fade at the bottom edge: the bust never ends in a hard line above the captions.
        WebkitMaskImage: "linear-gradient(to bottom, #000 82%, transparent 100%)",
        maskImage: "linear-gradient(to bottom, #000 82%, transparent 100%)",
      }}
    >
      {changing ? picture(previous, "prev", 1 - mix) : null}
      {picture(pose, "cur", changing ? mix : 1)}
    </div>
  );
};
