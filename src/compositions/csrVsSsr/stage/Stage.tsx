import React from "react";
import { AbsoluteFill } from "remotion";
import type { Events } from "../timeline";
import { Architecture } from "./Architecture";
import { Browsers } from "./Browsers";
import { Performance, Seo } from "./Compare";
import { Hook } from "./Hook";
import { Hydration } from "./Hydration";
import { Takeaway } from "./Takeaway";
import { Titles } from "./Titles";
import { UseCases } from "./UseCases";

/**
 * The whole video is one stage on the global timeline: nothing is mounted per scene. The browser
 * windows persist and transform; the other layers add and remove information around them.
 */
export const Stage: React.FC<{ e: Events }> = ({ e }) => (
  <AbsoluteFill>
    <Browsers e={e} />
    <Hook e={e} />
    <Architecture e={e} />
    <Hydration e={e} />
    <Performance e={e} />
    <Seo e={e} />
    <UseCases e={e} />
    <Takeaway e={e} />
    <Titles e={e} />
  </AbsoluteFill>
);
