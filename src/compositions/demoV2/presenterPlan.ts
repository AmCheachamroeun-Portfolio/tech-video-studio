import type { PoseKeyframe } from "../../components/presenter/poses";
import { demoV2SceneStarts as S } from "./config";

/**
 * Presenter plan for TechStudioDemoV2, as data (so it can be tested without a browser).
 * Reactions follow scene timing (global frames), by educational context:
 *   neutral = introduction · thinking = the question · point = look at a diagram element
 *   explaining = technical explanation · surprised = the key discovery · confident = takeaway.
 * The presenter is not in every scene: it steps out while the data table fills the stage and comes back
 * for the discovery (rows → JSON).
 * First half: bottom-left, pointing diagonally up-right (the default pointing pose).
 * Second half: bottom-right, pointing diagonally up-left with the mirrored pose (`allowMirror`), so the
 * gesture still leads toward the diagram.
 */
export const FIRST_HALF: PoseKeyframe[] = [
  { at: 0, pose: "neutral" },
  { at: S.hook + 96, pose: "thinking" },
  { at: S.request + 40, pointAt: { x: 690, y: 540 } }, // the browser
  { at: S.request + 130, pose: "explaining" },
  { at: S.process + 78, pointAt: { x: 800, y: 910 } }, // the database appears
  { at: S.process + 150, pose: "explaining" },
];

export const SECOND_HALF: PoseKeyframe[] = [
  { at: S.data + 90, pose: "surprised" }, // rows become JSON: the point many people get wrong
  { at: S.data + 160, pose: "explaining" },
  { at: S.response + 30, pointAt: { x: 280, y: 910 } }, // the server answers 200 OK (up-left, mirrored)
  { at: S.response + 112, pointAt: { x: 690, y: 540 } }, // Ada, Linus, Grace in the browser (up-left, mirrored)
  { at: S.response + 170, pose: "neutral" },
  { at: S.takeaway + 14, pose: "confident" },
];

/** When each presenter instance is on screen (frames). */
export const PRESENTER_WINDOWS = {
  first: { enterAt: 18, exitAt: S.process + 206 },
  second: { enterAt: S.data + 84 },
} as const;

/**
 * Slightly under the band height so the head keeps clear air below the server and database cards
 * (their bottom edge is also the top of the presenter band).
 */
export const PRESENTER_SCALE = 0.92;
/** Which corner each presenter instance stands in. */
export const PRESENTER_SIDES = { first: "left", second: "right" } as const;
/** Minimum gap between the presenter image box and any diagram, in px (the head adds ~11 px of headroom inside the box). */
export const PRESENTER_CLEARANCE = 20;
