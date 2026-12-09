import React from "react";
import { AbsoluteFill } from "remotion";

/** Minimal composition for diagnosing render failures (npm run render:doctor). No fonts, assets or audio. */
export const RenderSmoke: React.FC = () => (
  <AbsoluteFill style={{ background: "#07876D", color: "#fff", alignItems: "center", justifyContent: "center", fontSize: 40, fontFamily: "sans-serif" }}>
    smoke
  </AbsoluteFill>
);
