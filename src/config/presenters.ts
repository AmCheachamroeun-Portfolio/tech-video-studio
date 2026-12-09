import type { PresenterAssets } from "../components/presenter/Presenter";
import type { PoseMirrors, PoseName } from "../components/presenter/poses";

/**
 * Which presenter a video uses. Switch it in one place:
 *  - per project: change `defaultPresenterKind`
 *  - per video:   pass `presenter="anime"` (or `"none"`) as a composition prop (also editable in Studio's props panel)
 */
export type PresenterKind = "personal" | "anime";
export type PresenterChoice = PresenterKind | "none";

/** The owner's approved reaction pack. Files live in `public/presenters/personal/<pose>.png` and are git-ignored. */
export const PERSONAL_POSES: PoseName[] = ["neutral", "thinking", "pointUpRight", "surprised", "explaining", "confident"];

/** Size of the processed pose images (all poses share it, so heads line up between poses). */
export const PERSONAL_IMAGE_SIZE = { width: 520, height: 469 } as const;

/**
 * Optional mirrored poses. Only drawn when a `<Presenter allowMirror>` asks for them; the PNG is never modified,
 * the picture is just flipped on screen. The up-left point is the horizontal mirror of the up-right point.
 */
export const PERSONAL_MIRRORS: PoseMirrors = { pointUpLeft: "pointUpRight" };

export const presenterAssets: Record<PresenterKind, PresenterAssets> = {
  personal: {
    kind: "images",
    dir: "presenters/personal",
    ext: "png",
    availablePoses: PERSONAL_POSES,
    size: PERSONAL_IMAGE_SIZE,
    mirrors: PERSONAL_MIRRORS,
  },
  /** Original illustrated placeholder drawn in code. Always available, needs no files. */
  anime: { kind: "svg" },
};

/** The approved default presenter: the owner's personal reaction pack. */
export const defaultPresenterKind: PresenterKind = "personal";

export const resolvePresenterAssets = (kind: PresenterKind | undefined): PresenterAssets =>
  presenterAssets[kind ?? defaultPresenterKind];
