import React from "react";
import { TechVideo } from "../../components/layouts/TechVideo";
import { Presenter } from "../../components/presenter";
import { defaultPresenterKind } from "../../config/presenters";
import type { TechVideoProps } from "../../types/video";
import { FIRST_HALF, PRESENTER_SCALE, PRESENTER_SIDES, PRESENTER_WINDOWS as W, SECOND_HALF } from "./presenterPlan";
import { demoV2Scenes } from "./scenes";

/**
 * TechStudioDemoV2: binds the V2 scene registry and presenter to the generic TechVideo engine.
 * Which presenter shows (personal photos by default, the anime placeholder, or none) comes from the `presenter` prop.
 * Poses and timing: presenterPlan.ts.
 */
export const TechStudioDemoV2: React.FC<TechVideoProps> = (props) => {
  const choice = props.presenter ?? defaultPresenterKind;
  return (
    <TechVideo
      {...props}
      registry={demoV2Scenes}
      overlay={
        choice === "none" ? null : (
          <>
            <Presenter kind={choice} side={PRESENTER_SIDES.first} scale={PRESENTER_SCALE} timeline={FIRST_HALF} enterAt={W.first.enterAt} exitAt={W.first.exitAt} />
            <Presenter kind={choice} side={PRESENTER_SIDES.second} allowMirror scale={PRESENTER_SCALE} timeline={SECOND_HALF} enterAt={W.second.enterAt} />
          </>
        )
      }
    />
  );
};
