import React, { useMemo } from "react";
import { SceneHeadline } from "../../components/layouts/SceneHeadline";
import { TechVideo } from "../../components/layouts/TechVideo";
import { Presenter } from "../../components/presenter";
import { buildPresenterPlan } from "../../components/presenter/narrationPlan";
import { defaultPresenterKind } from "../../config/presenters";
import { beatsFromResolved } from "../../lib/beats";
import { resolveVideoSync } from "../../lib/resolve";
import type { SceneRegistry, TechVideoProps } from "../../types/video";
import { planChoreography } from "./choreography";
import { PRESENTER, REACTIONS } from "./config";
import { ApiStage } from "./stage";

const scenes: SceneRegistry = { headline: SceneHeadline };

/**
 * TechStudioDemoV3: headline scenes in the narration-driven series, one continuous diagram above them,
 * and a presenter whose reactions follow narration segments.
 */
export const TechStudioDemoV3: React.FC<TechVideoProps> = (props) => {
  const resolved = useMemo(() => props.resolved ?? resolveVideoSync(props.config), [props.resolved, props.config]);
  const beats = useMemo(() => beatsFromResolved(resolved), [resolved]);
  const plan = useMemo(() => planChoreography(beats), [beats]);
  const reactions = useMemo(
    () => (resolved.narration ? buildPresenterPlan(resolved.narration, REACTIONS).timeline : [{ at: 0, pose: "neutral" as const }]),
    [resolved],
  );
  const choice = props.presenter ?? defaultPresenterKind;
  return (
    <TechVideo
      {...props}
      resolved={resolved}
      registry={scenes}
      overlay={
        <>
          <ApiStage beats={beats} plan={plan} />
          {choice === "none" || !PRESENTER.visible ? null : (
            <Presenter kind={choice} side={PRESENTER.side} scale={PRESENTER.scale} timeline={reactions} enterAt={PRESENTER.enterAt} />
          )}
        </>
      }
    />
  );
};
