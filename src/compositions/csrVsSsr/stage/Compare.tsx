import React from "react";
import { AbsoluteFill, useCurrentFrame } from "remotion";
import { Txt } from "../../../components/typography/Txt";
import { CodeDoc } from "../../../components/web/documents";
import { Label, SearchEngineBar, StepFlow, StepState } from "../../../components/web/parts";
import { PRODUCTS, priceText } from "../../../components/web/products";
import { useTheme } from "../../../config/ThemeContext";
import { easings, progress } from "../../../lib/animation";
import { between } from "../../../lib/keyframes";
import { COLUMN_CENTERS, COLUMNS, COMPARE_STEPS } from "../geometry";
import type { Events } from "../timeline";

/** Each step loads until the next one starts; it never shows a duration or a number. */
const states = (frame: number, starts: readonly number[], lastLoad = 22): StepState[] =>
  starts.map((at, i) => {
    const end = i < starts.length - 1 ? starts[i + 1] : at + lastLoad;
    return frame < at ? "idle" : frame < end ? "loading" : "done";
  });

const CSR_STEPS = ["Get HTML shell", "Load JavaScript", "Fetch data", "Build UI", "Content visible"];
const SSR_STEPS = ["Server gets data", "Server renders HTML", "Send HTML", "Content visible", "+ JS: interactive"];

export const Performance: React.FC<{ e: Events }> = ({ e }) => {
  const frame = useCurrentFrame();
  const c = useTheme().colors;
  const p = e.performance;
  const o = between(frame, p.start + 10, e.seo.start - 4);
  if (o <= 0.001) {
    return null;
  }
  const csr = states(frame, p.csr, 10);
  const ssr = states(frame, p.ssr, 30);
  const work = between(frame, p.serverWork, undefined);
  return (
    <AbsoluteFill style={{ opacity: o }}>
      <Label x={COLUMN_CENTERS[0]} y={414} text="CSR" accent="blue" size={34} />
      <Label x={COLUMN_CENTERS[1]} y={414} text="SSR" size={34} />
      <StepFlow x={COLUMNS[0].x} y={COMPARE_STEPS.y} width={COLUMNS[0].width} rowHeight={COMPARE_STEPS.rowHeight} steps={CSR_STEPS.map((text, i) => ({ text, state: csr[i], strong: i === 4 }))} />
      <StepFlow x={COLUMNS[1].x} y={COMPARE_STEPS.y} width={COLUMNS[1].width} rowHeight={COMPARE_STEPS.rowHeight} accent="emerald" steps={SSR_STEPS.map((text, i) => ({ text, state: ssr[i], strong: i === 3 }))} />
      <div style={{ position: "absolute", left: COLUMNS[1].x - 6, top: COMPARE_STEPS.y - 6, width: COLUMNS[1].width + 6, height: 2 * COMPARE_STEPS.rowHeight, boxSizing: "border-box", borderRadius: 22, border: `5px solid ${c.amber}`, opacity: work }} />
      <Label x={COLUMN_CENTERS[1]} y={COMPARE_STEPS.y - 26} text="More work for the server" accent="amber" size={28} solid opacity={work} />
    </AbsoluteFill>
  );
};

const SHELL = ['<div id="app">', "</div>", "<script", '  src="app.js">', "</script>", ""];
const CONTENT = PRODUCTS.flatMap((p) => [`<h3>${p.name}</h3>`, `<p>${priceText(p)}</p>`]);

const Statement: React.FC<{ y: number; head: string; text: string; o: number }> = ({ y, head, text, o }) => {
  const c = useTheme().colors;
  return o <= 0.001 ? null : (
    <div style={{ position: "absolute", left: 112, top: y, width: 800, padding: "22px 0 26px", borderRadius: 28, background: c.surface, border: `3px solid ${c.line}`, boxShadow: `0 18px 40px rgba(${c.shadow},0.10)`, opacity: o, translate: `0px ${(1 - o) * 18}px` }}>
      <Txt size={38} weight={700} tone="soft" align="center">
        {head}
      </Txt>
      <Txt size={54} weight={800} align="center">
        {text}
      </Txt>
    </div>
  );
};

export const Seo: React.FC<{ e: Events }> = ({ e }) => {
  const frame = useCurrentFrame();
  const s = e.seo;
  const o = between(frame, s.start + 18, e.uses.start - 4);
  if (o <= 0.001) {
    return null;
  }
  const docs = 1 - progress(frame, s.notFaster - 12, 14, easings.exit);
  const crawl = (at: number) => 0.25 + 0.75 * progress(frame, at, 16);
  const run: StepState = frame < s.csrRunJs ? "idle" : frame < s.csrFound ? "loading" : "done";
  return (
    <AbsoluteFill style={{ opacity: o }}>
      <SearchEngineBar x={512} y={436} width={780} query="laptop price" />
      <AbsoluteFill style={{ opacity: docs }}>
        <Label x={COLUMN_CENTERS[0]} y={558} text="CSR: first HTML" accent="blue" size={32} />
        <Label x={COLUMN_CENTERS[1]} y={558} text="SSR: first HTML" size={32} />
        <CodeDoc x={COLUMNS[0].x} y={606} width={COLUMNS[0].width} title="Empty shell" accent="blue" opacity={crawl(s.csrCrawl)} lines={SHELL.map((text, i) => ({ text, mark: i < 2 && frame >= s.csrCrawl + 20 ? ("warn" as const) : undefined }))} />
        <CodeDoc x={COLUMNS[1].x} y={606} width={COLUMNS[1].width} title="Content inside" accent="emerald" opacity={crawl(s.ssrCrawl)} lines={CONTENT.map((text, i) => ({ text, mark: frame >= s.ssrCrawl + 14 + i * 5 ? ("accent" as const) : undefined }))} />
        <Label x={COLUMN_CENTERS[0]} y={984} text="May need one more step" accent="amber" size={29} opacity={between(frame, s.csrRunJs, undefined)} />
        <StepFlow x={COLUMNS[0].x} y={1026} width={COLUMNS[0].width} accent="amber" rowHeight={80} gap={16} steps={[{ text: "Run JavaScript", state: run }, { text: "Content found", state: frame >= s.csrFound ? "done" : "idle", strong: true }]} />
        <StepFlow x={COLUMNS[1].x} y={1026} width={COLUMNS[1].width} accent="emerald" rowHeight={80} gap={16} steps={[{ text: "Content readable", state: frame >= s.ssrFound ? "done" : frame >= s.ssrCrawl + 14 ? "loading" : "idle", strong: true }]} />
      </AbsoluteFill>
      <Statement y={590} head="This does not mean" text="SSR is always faster" o={between(frame, s.notFaster, undefined)} />
      <Statement y={826} head="and it does not mean" text="CSR cannot do SEO" o={between(frame, s.canSeo, undefined)} />
    </AbsoluteFill>
  );
};
