import React from "react";
import { AbsoluteFill, useCurrentFrame } from "remotion";
import { Connection, DataPacket } from "../../../components/diagrams/flow";
import { ServerNode } from "../../../components/diagrams/nodes";
import { Label, RenderBadge } from "../../../components/web/parts";
import { easings, progress } from "../../../lib/animation";
import { between } from "../../../lib/keyframes";
import { COLUMN_CENTERS, TAKE_SERVER } from "../geometry";
import type { Events } from "../timeline";

const center = (b: { x: number; y: number; w: number; h: number }) => ({ x: b.x + b.w / 2, y: b.y + b.h / 2, width: b.w, height: b.h });

/** The whole lesson in one picture: the same two machines, and where the first content is built. */
export const Takeaway: React.FC<{ e: Events }> = ({ e }) => {
  const frame = useCurrentFrame();
  const t = e.takeaway;
  if (frame < t.start) {
    return null;
  }
  const o = progress(frame, t.start + 12, 18);
  const left = progress(frame, t.csr, 28, easings.inOut);
  const right = progress(frame, t.ssr, 28, easings.inOut);
  const q = between(frame, t.where, t.csr + 4);
  const [cx, sx] = COLUMN_CENTERS;
  return (
    <AbsoluteFill style={{ opacity: o }}>
      <Label x={cx} y={408} text="CSR: in the Browser" accent="blue" size={32} opacity={between(frame, t.csr, undefined)} />
      <Label x={sx} y={408} text="SSR: on the Server" size={32} opacity={between(frame, t.ssr, undefined)} />
      <Connection points={[{ x: cx, y: 856 }, { x: cx, y: 768 }]} start={t.start + 14} duration={18} accent="blue" dashed width={7} arrow="both" />
      <Connection points={[{ x: sx, y: 856 }, { x: sx, y: 768 }]} start={t.start + 20} duration={18} accent="emerald" dashed width={7} arrow="both" />
      <ServerNode {...center(TAKE_SERVER.left)} label="Server" accent="blue" status={frame >= t.csr ? "idle" : "active"} />
      <ServerNode {...center(TAKE_SERVER.right)} label="Server" accent="emerald" status={frame >= t.send ? "success" : frame >= t.ssr ? "loading" : "active"} />
      <Label x={512} y={812} text="Initial content?" accent="amber" size={34} solid opacity={q} />
      <RenderBadge x={cx} y={812 + (794 - 812) * left} text="Builds the UI" accent="blue" opacity={between(frame, t.csr, undefined)} active={frame < t.csr + 60} />
      <RenderBadge x={sx} y={812 + (832 - 812) * right} text="Builds HTML" opacity={between(frame, t.ssr, undefined)} active={frame >= t.ssr && frame < t.send} />
      <DataPacket points={[{ x: sx, y: 800 }, { x: sx, y: 690 }]} start={t.send} duration={26} kind="response" accent="emerald" label="HTML" width={140} height={56} />

      <Label x={662} y={1130} text="Neither is always better" size={40} accent="amber" opacity={between(frame, t.neither + 6, undefined)} />
      <Label x={662} y={1236} text="Choose by your app's needs" size={38} solid opacity={between(frame, t.choose, undefined)} />
    </AbsoluteFill>
  );
};
