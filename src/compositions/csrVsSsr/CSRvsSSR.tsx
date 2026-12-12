import React, { useMemo } from "react";
import { TechVideo } from "../../components/layouts/TechVideo";
import { Presenter } from "../../components/presenter";
import { defaultPresenterKind } from "../../config/presenters";
import { resolveVideoSync } from "../../lib/resolve";
import type { SceneRegistry, TechVideoProps } from "../../types/video";
import { PRESENTER_SCALE } from "./geometry";
import { presenterAppearances } from "./presenterTrack";
import { Stage } from "./stage/Stage";
import { anchorsFrom, planEvents } from "./timeline";

/** Scenes carry no pictures: they only keep the narration's sections for synchronisation. */
const Empty: React.FC = () => null;
const scenes: SceneRegistry = { stage: Empty };

/**
 * Production video 001: one continuous stage above the shared background, the presenter as an
 * occasional guide, and the approved narration with its captions from the shared engine.
 */
export const CSRvsSSR: React.FC<TechVideoProps> = (props) => {
  const resolved = useMemo(() => props.resolved ?? resolveVideoSync(props.config), [props.resolved, props.config]);
  const events = useMemo(() => planEvents(anchorsFrom(resolved, props.config.fps)), [resolved, props.config.fps]);
  const choice = props.presenter ?? defaultPresenterKind;
  return (
    <TechVideo
      {...props}
      resolved={resolved}
      registry={scenes}
      overlay={
        <>
          <Stage e={events} />
          {choice === "none"
            ? null
            : presenterAppearances(events).map((a) => (
                <Presenter key={a.id} kind={choice} side={a.side} scale={PRESENTER_SCALE} anchor={a.anchor} enterAt={a.enterAt} exitAt={a.exitAt} timeline={a.timeline} />
              ))}
        </>
      }
    />
  );
};
