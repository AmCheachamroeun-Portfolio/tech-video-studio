import React from "react";
import { TechVideo } from "../../components/layouts/TechVideo";
import type { TechVideoProps } from "../../types/video";
import { demoScenes } from "./scenes";

/** TechStudioDemo: binds the demo scene registry to the generic TechVideo engine. */
export const TechStudioDemo: React.FC<TechVideoProps> = (props) => (
  <TechVideo {...props} registry={demoScenes} />
);
