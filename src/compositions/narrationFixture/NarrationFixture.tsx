import React, { useMemo } from "react";
import { TechVideo } from "../../components/layouts/TechVideo";
import { Presenter } from "../../components/presenter";
import { buildPresenterPlan } from "../../components/presenter/narrationPlan";
import { defaultPresenterKind } from "../../config/presenters";
import type { TechVideoProps } from "../../types/video";
import { PRESENTER_SCALE } from "../demoV2/presenterPlan";
import { fixtureReactions } from "./config";
import { fixtureScenes } from "./scenes";

/**
 * NarrationFixture: binds the fixture scenes and a presenter whose reactions follow narration segments
 * (see fixtureReactions) to the generic TechVideo engine. Synthetic test video, not a real topic.
 */
export const NarrationFixture: React.FC<TechVideoProps> = (props) => {
  const choice = props.presenter ?? defaultPresenterKind;
  const timeline = props.resolved?.narration;
  const plan = useMemo(() => (timeline ? buildPresenterPlan(timeline, fixtureReactions, { visibleFrom: { segment: "001" } }) : null), [timeline]);
  return (
    <TechVideo
      {...props}
      registry={fixtureScenes}
      overlay={
        choice === "none" || !plan ? null : (
          <Presenter kind={choice} side="left" allowMirror scale={PRESENTER_SCALE} timeline={plan.timeline} enterAt={plan.enterAt} exitAt={plan.exitAt} />
        )
      }
    />
  );
};
