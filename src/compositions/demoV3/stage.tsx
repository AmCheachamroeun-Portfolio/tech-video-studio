import React from "react";
import { AbsoluteFill, useCurrentFrame, useVideoConfig } from "remotion";
import { ApiGate, Tag } from "../../components/diagrams/api";
import { DataTable, JsonCard, UserListView } from "../../components/diagrams/data";
import { Connection, DataPacket } from "../../components/diagrams/flow";
import { BrowserWindow, DatabaseNode, NodeStatus, ServerNode } from "../../components/diagrams/nodes";
import { easings, Point, progress, settle } from "../../lib/animation";
import { Beat, beatValue } from "../../lib/beats";
import type { Choreography, Trip } from "./choreography";
import { JSON_LINES, USERS } from "./config";
import { GEO } from "./geometry";

const points = (p: readonly Point[]): Point[] => p.map((q) => ({ x: q.x, y: q.y }));

const Layer: React.FC<{ opacity?: number; children: React.ReactNode }> = ({ opacity = 1, children }) =>
  opacity <= 0.001 ? null : <AbsoluteFill style={{ opacity }}>{children}</AbsoluteFill>;

/** 0 → 1 → 0 while a packet passes the gate, which sits around the middle of its lane. */
const passing = (frame: number, t: Trip): number =>
  progress(frame, t.at + t.travel * 0.45, 8, easings.smooth) * (1 - progress(frame, t.arrive + 4, 12, easings.exit));

/**
 * The whole diagram, drawn once above the headline scenes. Components stay mounted and move, dim or
 * light up as each narration phrase begins (`beatValue`), so the picture is continuous.
 */
export const ApiStage: React.FC<{ beats: Beat[]; plan: Choreography }> = ({ beats, plan }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const [, request, process, response, takeaway] = beats;
  const v = (values: number[], duration?: number) => beatValue(frame, beats, values, duration);
  const beat = beats.reduce((current, b, i) => (frame >= b.from ? i : current), 0);

  // Browser: full size, except while the server works with the database.
  const mini = v([0, 0, 1, 0, 0]);
  const scale = 1 + (GEO.miniBrowser.scale - 1) * mini;
  const dx = (GEO.miniBrowser.x - GEO.browser.x) * mini;
  const dy = (GEO.miniBrowser.y - GEO.browser.y) * mini;
  const browserStatus: NodeStatus =
    frame >= plan.response.arrive ? "success" : frame >= plan.request.at ? "loading" : beat === 1 ? "active" : "idle";

  const serverStatus: NodeStatus =
    beat === 1
      ? frame >= plan.request.arrive ? "active" : "idle"
      : beat === 2
        ? frame >= plan.recordsAt ? "success" : "loading"
        : beat === 3
          ? frame >= plan.response.at ? "success" : "loading"
          : beat === 4 ? "active" : "idle";
  const dbStatus: NodeStatus =
    beat === 2 ? (frame >= plan.rows.at ? "success" : frame >= plan.query.arrive ? "loading" : "idle") : beat === 4 ? "active" : "idle";

  const gateLit = Math.max(
    beat === 1 ? passing(frame, plan.request) : 0,
    beat === 3 ? passing(frame, plan.response) : 0,
    progress(frame, plan.apiTakeawayAt, 16, easings.smooth),
  );
  const question = settle(frame, fps, plan.questionAt, 18) * (1 - progress(frame, request.from, 8, easings.exit));
  const intro = (delay: number) => settle(frame, fps, delay, 20);
  const rise = (delay: number): React.CSSProperties => ({ opacity: Math.min(1, intro(delay) * 1.5), translate: `0px ${(1 - intro(delay)) * 24}px` });

  return (
    <AbsoluteFill>
      {/* Hook: the open question "how are these two connected?" */}
      <Layer opacity={v([1, 0, 0, 0, 0])}>
        <Connection points={[{ x: 424, y: 540 }, { x: 272, y: 540 }, { x: 272, y: 804 }]} start={14} duration={26} accent="emerald" dashed width={7} arrow="both" />
      </Layer>
      {/* While the server works: a quiet link back to the client that is waiting. */}
      <Layer opacity={v([0, 0, 0.6, 0, 0])}>
        {/* Two pieces, so the line never runs through the dimmed API box. */}
        <Connection points={[{ x: 272, y: 574 }, { x: 272, y: GEO.gate.y - GEO.gate.height / 2 - 6 }]} start={process.from} duration={10} accent="blue" dashed width={6} arrow="none" />
        <Connection points={[{ x: 272, y: GEO.gate.y + GEO.gate.height / 2 + 6 }, { x: 272, y: 804 }]} start={process.from + 6} duration={10} accent="blue" dashed width={6} arrow="none" />
      </Layer>
      <Layer opacity={v([0, 1, 0, 0, 1])}>
        <Connection points={points(GEO.requestPath)} start={plan.requestLaneAt} duration={22} accent="blue" dashed width={7} />
      </Layer>
      <Layer opacity={v([0, 0, 0, 1, 1])}>
        <Connection points={points(GEO.responsePath)} start={plan.response.at - 8} duration={plan.response.travel + 8} accent="emerald" dashed width={7} />
      </Layer>
      <Layer opacity={v([0, 0, 1, 0, 1])}>
        <Connection points={points(GEO.queryPath)} start={plan.query.at - 8} duration={plan.query.travel + 8} accent="blue" dashed width={7} />
        <Connection points={points(GEO.rowsPath)} start={plan.rows.at - 8} duration={plan.rows.travel + 8} accent="emerald" dashed width={7} />
      </Layer>

      <Layer opacity={v([1, 1, 0.5, 1, 1])}>
        <AbsoluteFill style={{ transformOrigin: `${GEO.browser.x}px ${GEO.browser.y}px`, transform: `translate(${dx}px, ${dy}px) scale(${scale})` }}>
          <AbsoluteFill style={rise(-16)}>
            <BrowserWindow x={GEO.browser.x} y={GEO.browser.y} width={GEO.browser.width} height={GEO.browser.height} url="myapp.com/users" status={browserStatus} accent="blue">
              <UserListView users={USERS} skeletonAt={8} revealAt={plan.response.arrive} />
            </BrowserWindow>
            <Tag x={GEO.clientTag.x} y={GEO.clientTag.y} text="Client" accent="blue" delay={-10} />
          </AbsoluteFill>
        </AbsoluteFill>
      </Layer>

      <AbsoluteFill style={rise(-12)}>
        <ServerNode x={GEO.server.x} y={GEO.server.y} width={GEO.server.width} height={GEO.server.height} label="Server" accent="emerald" status={serverStatus} />
      </AbsoluteFill>

      <Layer opacity={v([0, 0, 1, 0, 1])}>
        <DatabaseNode x={GEO.db.x} y={GEO.db.y} width={GEO.db.width} height={GEO.db.height} label="Database" accent="emerald" status={dbStatus} />
      </Layer>

      <Layer opacity={v([1, 1, 0.5, 1, 1])}>
        <AbsoluteFill style={rise(-8)}>
          <ApiGate x={GEO.gate.x} y={GEO.gate.y} width={GEO.gate.width} height={GEO.gate.height} lit={gateLit} question={question} />
        </AbsoluteFill>
      </Layer>

      {/* Scene 2: request */}
      <Layer opacity={v([0, 1, 0, 0, 0], 10)}>
        <Tag x={GEO.directionTag.x} y={GEO.directionTag.y - 150} text="Request ↓" accent="blue" delay={plan.requestLaneAt} />
        <DataPacket points={points(GEO.requestPacket)} start={plan.request.at} duration={plan.request.travel} kind="request" label="GET /users" accent="blue" width={250} height={60} />
      </Layer>

      {/* Scene 3: query and records */}
      <Layer opacity={v([0, 0, 1, 0, 0], 10)}>
        <DataPacket points={[{ x: 490, y: 862 }, { x: 590, y: 862 }]} start={plan.query.at} duration={plan.query.travel} kind="request" label="SQL" accent="blue" width={106} height={54} />
        <DataPacket points={[{ x: 590, y: 958 }, { x: 490, y: 958 }]} start={plan.rows.at} duration={plan.rows.travel} kind="response" label="ROWS" accent="emerald" width={124} height={54} />
        <Connection points={[{ x: GEO.db.x, y: 806 }, { x: GEO.db.x, y: 778 }]} start={plan.recordsAt} duration={8} accent="emerald" width={6} track={false} />
        <AbsoluteFill style={{ transformOrigin: `${GEO.records.x}px ${GEO.records.y}px`, scale: String(GEO.records.scale) }}>
          <DataTable x={GEO.records.x} y={GEO.records.y} width={GEO.records.width} title="3 records" columns={["id", "name"]} columnFractions={[0.25, 0.75]} rows={USERS.map((u) => [u.id, u.name])} start={plan.recordsAt} />
        </AbsoluteFill>
      </Layer>

      {/* Scene 4: response */}
      <Layer opacity={v([0, 0, 0, 1, 0], 12)}>
        <JsonCard x={GEO.json.x} y={GEO.json.y} width={GEO.json.width} lines={JSON_LINES} start={plan.jsonAt} lineGap={3} title="HTTP 200 OK · JSON" accent="emerald" fontSize={GEO.json.fontSize} lineHeight={GEO.json.lineHeight} />
        <Tag x={GEO.directionTag.x} y={GEO.directionTag.y} text="Response ↑" accent="emerald" delay={response.from + 8} />
        <DataPacket points={points(GEO.responsePacket)} start={plan.response.at} duration={plan.response.travel} kind="response" label="200 OK" accent="emerald" width={170} height={60} />
      </Layer>

      {/* Scene 5: one recap trip around the whole system */}
      {frame >= takeaway.from
        ? [GEO.requestPath, GEO.queryPath, GEO.rowsPath, GEO.responsePath].map((path, i) => (
            <DataPacket key={i} points={points(path)} start={plan.loop[i].at} duration={plan.loop[i].travel} kind="token" accent={i < 2 ? "blue" : "emerald"} width={38} height={38} />
          ))
        : null}
    </AbsoluteFill>
  );
};
