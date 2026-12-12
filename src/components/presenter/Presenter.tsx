import React, { useState } from "react";
import { Img, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { Point, easings, progress, settle } from "../../lib/animation";
import { STAGE } from "../../lib/layout";
import { PresenterKind, resolvePresenterAssets } from "../../config/presenters";
import { Character } from "./Character";
import { POSE_NAMES, PoseKeyframe, PoseMirrors, PoseName, resolvePose, resolvePoseFile } from "./poses";

/** Where the presenter's pictures come from. */
export type PresenterAssets =
  | { kind: "svg" }
  | {
      kind: "images";
      /** Folder inside `public/`, e.g. "presenters/personal". Files are `<dir>/<pose>.<ext>`. */
      dir: string;
      ext?: "png" | "webp";
      /** Poses you actually have. Others use their fallback (see POSE_FALLBACKS), finally `neutral`. */
      availablePoses?: PoseName[];
      /** Intrinsic size of your images, used to keep the aspect ratio. Default 1200×1100. */
      size?: { width: number; height: number };
      /**
       * Poses that may be drawn as a horizontally flipped copy of another pose, e.g. `{ pointUpLeft: "pointUpRight" }`.
       * Used only when the Presenter has `allowMirror`. The image file itself is never modified.
       */
      mirrors?: PoseMirrors;
    };

export type PresenterProps = {
  /** Pose changes over time. Frames are relative to the parent Sequence (or the composition). */
  timeline: PoseKeyframe[];
  /** Which pack: "personal" (default, owner's photos) or "anime" (SVG placeholder). Ignored when `assets` is given. */
  kind?: PresenterKind;
  side?: "left" | "right";
  /** 1 = the presenter band height (275 px). */
  scale?: number;
  /** Bottom-centre of the presenter in canvas px. Defaults to the corner of the presenter band. */
  anchor?: Point;
  /** Extra offset in px. */
  offset?: Point;
  visible?: boolean;
  /** Overall opacity, 0 to 1 (default 1). Entrance and exit fades multiply with it. */
  opacity?: number;
  /**
   * Allow flipped copies of a pose where the pack lists one in `mirrors` (e.g. pointUpLeft from pointUpRight).
   * Default false. A flipped photo is a mirror image of the real face: use it for short pointing gestures only.
   */
  allowMirror?: boolean;
  /** Entrance start frame and exit start frame. */
  enterAt?: number;
  exitAt?: number;
  /** Subtle breathing. No facial animation and no lip sync. */
  idle?: boolean;
  /** Explicit assets; wins over `kind`. */
  assets?: PresenterAssets;
};

const BASE_HEIGHT = STAGE.presenter.height;
const SVG_ASPECT = 400 / 360;
const IMAGE_FALLBACK_ASPECT = 1200 / 1100;
const CROSSFADE = 12;

const aspectOf = (assets: PresenterAssets): number =>
  assets.kind === "svg" ? SVG_ASPECT : assets.size ? assets.size.width / assets.size.height : IMAGE_FALLBACK_ASPECT;

/** Default bottom-centre anchor for each corner, kept inside the platform-safe width. */
export const presenterAnchor = (side: "left" | "right", scale = 1, aspect = SVG_ASPECT): Point => {
  const width = BASE_HEIGHT * aspect * scale;
  return {
    x: side === "left" ? STAGE.presenter.x + width / 2 : STAGE.presenter.x + STAGE.presenter.width - width / 2,
    y: STAGE.presenter.y + STAGE.presenter.height,
  };
};

/** Box a presenter occupies at its default anchor; the layout tests use it. */
export const presenterBox = (side: "left" | "right", scale = 1, aspect = SVG_ASPECT) => {
  const a = presenterAnchor(side, scale, aspect);
  const width = BASE_HEIGHT * aspect * scale;
  const height = BASE_HEIGHT * scale;
  return { x: a.x - width / 2, y: a.y - height, width, height };
};

/** Soft fade at the bottom of a photo: fully opaque down to this fraction of the box, then transparent. */
export const PHOTO_FADE_START = 0.84;

export type PresenterFrameState = {
  /** Box at rest, canvas px. */
  left: number;
  top: number;
  width: number;
  height: number;
  /** Vertical offset of this frame (entrance rise, exit sink, breathing). */
  dy: number;
  rotate: number;
  opacity: number;
  /** Bottom to top. Two entries while one pose cross-fades into the next. */
  layers: { pose: PoseName; alpha: number }[];
};

/**
 * Everything the presenter shows on one frame, as plain data. The component draws from it; the same
 * data can drive another compositor, so both always agree. Returns null when nothing is visible.
 */
export const presenterFrameState = (
  props: Pick<PresenterProps, "timeline" | "side" | "scale" | "anchor" | "offset" | "visible" | "opacity" | "enterAt" | "exitAt" | "idle">,
  frame: number,
  fps: number,
  aspect: number,
  photo: boolean,
): PresenterFrameState | null => {
  const { timeline, side = "left", scale = 1, anchor, offset = { x: 0, y: 0 }, visible = true, opacity: baseOpacity = 1, enterAt = 0, exitAt, idle = true } = props;
  if (!visible) {
    return null;
  }
  const a = anchor ?? presenterAnchor(side, scale, aspect);
  const enter = settle(frame, fps, enterAt, 24);
  const out = exitAt === undefined ? 0 : progress(frame, exitAt, 18, easings.exit);
  const opacity = Math.min(1, enter * 1.5) * (1 - out) * Math.max(0, Math.min(1, baseOpacity));
  if (opacity <= 0.001) {
    return null;
  }
  const { pose, previous, sinceChange } = resolvePose(timeline, frame, a);
  const mix = progress(sinceChange, 0, CROSSFADE, easings.smooth);
  const changing = previous !== pose && sinceChange < CROSSFADE;
  const height = BASE_HEIGHT * scale;
  const width = height * aspect;
  // A photo only breathes a little (no rotation: a flat cut-out that wobbles looks fake).
  const breathe = idle ? Math.sin(frame / 30) * (photo ? 1.5 : 3) : 0;
  const rotate = idle && !photo ? Math.sin(frame / 52) * 0.7 : 0;
  const rise = (1 - enter) * 90 + out * 90;
  return {
    left: a.x - width / 2 + offset.x,
    top: a.y - height + offset.y,
    width,
    height,
    dy: rise + breathe,
    rotate,
    opacity,
    layers: changing ? [{ pose: previous, alpha: 1 - mix }, { pose, alpha: mix }] : [{ pose, alpha: 1 }],
  };
};

/**
 * On-screen presenter. Poses come from a timeline, so reactions follow scene timing (and later
 * narration timing) rather than lip sync. Everything is a pure function of the frame.
 * It sits in its own band between the stage and the captions, so it never covers either.
 */
export const Presenter: React.FC<PresenterProps> = (props) => {
  const { kind, allowMirror = false, assets: assetsProp } = props;
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const assets = assetsProp ?? resolvePresenterAssets(kind);
  // If personal pictures are missing (a fresh clone: they are git-ignored), show the SVG placeholder instead
  // of failing the whole render. verify:assets reports the missing files.
  const [pictureMissing, setPictureMissing] = useState(false);
  const effective: PresenterAssets = pictureMissing ? { kind: "svg" } : assets;
  const photo = effective.kind === "images";
  const state = presenterFrameState(props, frame, fps, aspectOf(effective), photo);
  if (!state) {
    return null;
  }

  const picture = (p: PoseName, key: string, alpha: number) => {
    if (effective.kind === "svg") {
      return (
        <div key={key} style={{ position: "absolute", inset: 0, opacity: alpha }}>
          <Character pose={p} frame={frame} />
        </div>
      );
    }
    const have = effective.availablePoses ?? [...POSE_NAMES];
    const { file, flip } = resolvePoseFile(p, have, effective.mirrors, allowMirror);
    return (
      <Img
        key={key}
        src={staticFile(`${effective.dir}/${file}.${effective.ext ?? "png"}`)}
        onError={() => setPictureMissing(true)}
        maxRetries={0}
        style={{
          position: "absolute",
          inset: 0,
          width: "100%",
          height: "100%",
          objectFit: "contain",
          objectPosition: "bottom",
          opacity: alpha,
          // Mirrored pose: flipped around its own centre line, so the picture stays in the same box.
          transform: flip ? "scaleX(-1)" : undefined,
        }}
      />
    );
  };

  // Soft fade at the bottom edge so the cut-off chest blends into the background above the captions.
  const fade = `linear-gradient(to bottom, #000 ${(photo ? PHOTO_FADE_START : 0.82) * 100}%, transparent 100%)`;

  return (
    <div
      style={{
        position: "absolute",
        left: state.left,
        top: state.top,
        width: state.width,
        height: state.height,
        opacity: state.opacity,
        translate: `0px ${state.dy}px`,
        rotate: `${state.rotate}deg`,
        transformOrigin: "50% 100%",
        WebkitMaskImage: fade,
        maskImage: fade,
      }}
    >
      {state.layers.map((layer, i) => picture(layer.pose, `${i}-${layer.pose}`, layer.alpha))}
    </div>
  );
};
