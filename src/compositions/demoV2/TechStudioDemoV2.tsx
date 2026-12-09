import React from "react";
import { TechVideo } from "../../components/layouts/TechVideo";
import { Presenter, PoseKeyframe } from "../../components/presenter";
import type { TechVideoProps } from "../../types/video";
import { demoV2SceneStarts as S } from "./config";
import { demoV2Scenes } from "./scenes";

/**
 * Presenter reactions follow scene timing (global frames). Swap the SVG placeholder for your own
 * transparent photos with `assets={{ kind: "images", dir: "presenters/<name>" }}`; nothing else changes.
 */
const LEFT: PoseKeyframe[] = [
  { at: 0, pose: "thinking" },
  { at: 96, pose: "confused" },
  { at: S.request + 40, pose: "explaining" },
  { at: S.process + 20, pose: "neutral" },
  { at: S.process + 78, pointAt: { x: 800, y: 910 } },
  { at: S.data + 10, pose: "surprised" },
  { at: S.data + 120, pose: "explaining" },
];

const RIGHT: PoseKeyframe[] = [
  { at: S.response + 40, pointAt: { x: 690, y: 360 } },
  { at: S.response + 170, pose: "neutral" },
  { at: S.takeaway + 20, pose: "happy" },
  { at: S.takeaway + 120, pose: "confident" },
];

/** TechStudioDemoV2: binds the V2 scene registry and presenter to the generic TechVideo engine. */
export const TechStudioDemoV2: React.FC<TechVideoProps> = (props) => (
  <TechVideo
    {...props}
    registry={demoV2Scenes}
    overlay={
      <>
        <Presenter side="left" timeline={LEFT} enterAt={20} exitAt={S.response - 14} />
        <Presenter side="right" timeline={RIGHT} enterAt={S.response + 16} />
      </>
    }
  />
);
