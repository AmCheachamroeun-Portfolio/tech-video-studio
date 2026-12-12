import React from "react";
import { AbsoluteFill, useCurrentFrame } from "remotion";
import { Txt } from "../../../components/typography/Txt";
import { between } from "../../../lib/keyframes";
import { CENTER, TITLE_TOP } from "../geometry";
import type { Events } from "../timeline";

export type Title = { at: number; text: string; sub?: string };

/** One quiet heading that names what is on screen. It changes with the explanation, never counts. */
export const titlesFor = (e: Events): Title[] => [
  { at: e.csr.start + 8, text: "Client-Side Rendering" },
  { at: e.ssr.move, text: "Server-Side Rendering" },
  { at: e.performance.start, text: "CSR vs SSR" },
  { at: e.performance.title, text: "Performance", sub: "A concept, not a benchmark" },
  { at: e.seo.start, text: "SEO" },
  { at: e.uses.start, text: "When to use which?", sub: "Common fits, not strict rules" },
  { at: e.combine.start, text: "One app, both strategies" },
  { at: e.takeaway.start, text: "Where is content built first?" },
];

export const Titles: React.FC<{ e: Events }> = ({ e }) => {
  const frame = useCurrentFrame();
  const titles = titlesFor(e);
  return (
    <AbsoluteFill>
      {titles.map((t, i) => {
        const next = titles[i + 1];
        const o = between(frame, t.at, next ? next.at - 6 : undefined, 16, 8);
        return o <= 0.001 ? null : (
          <div key={t.text} style={{ position: "absolute", left: CENTER - 440, width: 880, top: TITLE_TOP, opacity: o, translate: `0px ${(1 - o) * 10}px` }}>
            <Txt size={52} weight={800} align="center">
              {t.text}
            </Txt>
            {t.sub ? (
              <Txt size={28} weight={600} tone="soft" align="center" style={{ marginTop: 2 }}>
                {t.sub}
              </Txt>
            ) : null}
          </div>
        );
      })}
    </AbsoluteFill>
  );
};
