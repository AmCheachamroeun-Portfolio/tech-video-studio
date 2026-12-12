import type { PoseKeyframe } from "../../components/presenter/poses";
import { CENTER, PRESENTER_BOTTOM, PRESENTER_HOOK_BOTTOM, PRESENTER_SIZE } from "./geometry";
import type { Events } from "./timeline";

export type Appearance = {
  id: string;
  side: "left" | "right";
  /** Bottom centre in canvas px. */
  anchor: { x: number; y: number };
  enterAt: number;
  exitAt?: number;
  timeline: PoseKeyframe[];
};

const anchor = (side: "left" | "right", y = PRESENTER_BOTTOM) => ({
  x: side === "left" ? 72 + PRESENTER_SIZE.width / 2 : 2 * CENTER - 72 - PRESENTER_SIZE.width / 2,
  y,
});

/**
 * The presenter is a guide, not a fixture: five appearances, only where the layout leaves the lower
 * corner free (the geometry tests check that). Reactions follow the meaning of the narration.
 */
export const presenterAppearances = (e: Events): Appearance[] => [
  {
    id: "hook",
    side: "left",
    anchor: anchor("left", PRESENTER_HOOK_BOTTOM),
    enterAt: -8,
    exitAt: e.csr.start - 18,
    timeline: [
      { at: 0, pose: "neutral" },
      { at: e.hook.question, pose: "thinking" },
      { at: e.hook.explore, pose: "pointUpRight" },
    ],
  },
  {
    id: "hydration",
    side: "left",
    anchor: anchor("left"),
    // After the server row has left, so the two never cross-fade through each other.
    enterAt: e.hydration.start + 20,
    exitAt: e.performance.start - 18,
    timeline: [
      { at: 0, pose: "explaining" },
      { at: e.hydration.arrive, pose: "pointUpRight" },
    ],
  },
  {
    id: "misconception",
    side: "right",
    anchor: anchor("right"),
    enterAt: e.seo.notFaster - 10,
    exitAt: e.uses.start - 18,
    timeline: [{ at: 0, pose: "surprised" }],
  },
  {
    id: "choose",
    side: "left",
    anchor: anchor("left"),
    enterAt: e.uses.start + 6,
    exitAt: e.uses.dashboard - 20,
    timeline: [{ at: 0, pose: "thinking" }],
  },
  {
    id: "closing",
    side: "left",
    anchor: anchor("left"),
    enterAt: e.combine.start + 10,
    timeline: [
      { at: 0, pose: "explaining" },
      { at: e.combine.ssr, pose: "pointUpRight" },
      { at: e.takeaway.start, pose: "explaining" },
      { at: e.takeaway.neither, pose: "confident" },
    ],
  },
];
