import React from "react";
import { AbsoluteFill, useCurrentFrame } from "remotion";
import { Appear } from "../../components/animation/Appear";
import { DataTable, JsonCard, UserListView, UserRecord } from "../../components/diagrams/data";
import { Connection, DataPacket, DataTransform, StatusBadge } from "../../components/diagrams/flow";
import { useAccent } from "../../components/diagrams/illustrations";
import { BrowserWindow, ClientDevice, DatabaseNode, NodeStatus, ServerNode } from "../../components/diagrams/nodes";
import { AnimatedText } from "../../components/typography/AnimatedText";
import { Txt } from "../../components/typography/Txt";
import { useTheme } from "../../config/ThemeContext";
import { easings, progress, settle } from "../../lib/animation";
import { STAGE } from "../../lib/layout";
import { DUR } from "../../lib/pacing";
import type { SceneComponentProps, SceneRegistry } from "../../types/video";
import { GEO } from "./geometry";
import { useVideoConfig } from "remotion";

const USERS: UserRecord[] = [
  { id: 1, name: "Ada" },
  { id: 2, name: "Linus" },
  { id: 3, name: "Grace" },
];

const stage = (children: React.ReactNode) => <AbsoluteFill>{children}</AbsoluteFill>;
const layer: React.CSSProperties = { position: "absolute", inset: 0 };

/** Headline band: one English line plus one small Khmer line. Fixed height, so it never pushes content. */
const Headline: React.FC<{ text: string; sub?: string; keywords?: string[]; delay?: number }> = ({ text, sub, keywords, delay = 6 }) => (
  <div
    style={{
      position: "absolute",
      left: STAGE.headline.x,
      top: STAGE.headline.y,
      width: STAGE.headline.width,
      height: STAGE.headline.height,
      display: "flex",
      flexDirection: "column",
      alignItems: "center",
      justifyContent: "flex-start",
    }}
  >
    <AnimatedText text={text} size={60} weight={800} align="center" duration={DUR.text} gap={3} delay={delay} keywords={keywords} keywordTone="emerald" lineHeight={1.2} />
    {sub ? (
      <Appear delay={delay + 14} from="up" distance={14} duration={DUR.text}>
        <Txt size={38} tone="soft" weight={600} align="center">
          {sub}
        </Txt>
      </Appear>
    ) : null}
  </div>
);

/** Small pill used for "steps" and short labels. */
const Chip: React.FC<{ x: number; y: number; text: string; delay: number; accent?: "emerald" | "blue" | "amber"; done?: number; mono?: boolean; size?: number }> = ({
  x,
  y,
  text,
  delay,
  accent = "emerald",
  done,
  mono = true,
  size = 28,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const theme = useTheme();
  const a = useAccent(accent);
  const enter = settle(frame, fps, delay, DUR.text);
  const checked = done === undefined ? 0 : progress(frame, done, 8, easings.smooth);
  return (
    <div
      style={{
        position: "absolute",
        left: x,
        top: y,
        translate: `-50% calc(-50% + ${(1 - enter) * 16}px)`,
        opacity: Math.min(1, enter * 1.5),
        display: "flex",
        alignItems: "center",
        gap: 12,
        padding: "10px 26px",
        borderRadius: 999,
        whiteSpace: "nowrap",
        background: checked > 0.5 ? theme.colors.emeraldTint : theme.colors.surface,
        border: `3px solid ${checked > 0.5 ? theme.colors.emerald : a.solid}`,
      }}
    >
      <Txt mono={mono} size={size} weight={600}>
        {text}
      </Txt>
      {done !== undefined ? (
        <div style={{ width: 28, height: 28, borderRadius: 14, background: theme.colors.emerald, opacity: checked, scale: 0.6 + 0.4 * checked, color: "#fff", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 18, fontWeight: 800, fontFamily: theme.fonts.latin }}>
          ✓
        </div>
      ) : null}
    </div>
  );
};

/** Pulsing "?" used in the opening hook. Pulse is a sine of the frame. */
const QuestionMark: React.FC<{ x: number; y: number; delay: number }> = ({ x, y, delay }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const theme = useTheme();
  const enter = settle(frame, fps, delay, DUR.component);
  const pulse = 1 + 0.05 * Math.sin((frame - delay) / 6);
  return (
    <div
      style={{
        position: "absolute",
        left: x,
        top: y,
        width: 84,
        height: 84,
        translate: "-50% -50%",
        scale: enter * pulse,
        opacity: Math.min(1, enter * 1.5),
        borderRadius: 42,
        background: theme.colors.amber,
        color: "#fff",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        fontFamily: theme.fonts.latin,
        fontWeight: 800,
        fontSize: 52,
      }}
    >
      ?
    </div>
  );
};

/* ───────────────────────── Scene 1: hook ───────────────────────── */

const HookScene: React.FC<SceneComponentProps> = () => (
  <AbsoluteFill>
    <div style={{ position: "absolute", left: STAGE.headline.x, top: 244, width: STAGE.headline.width, display: "flex", flexDirection: "column", alignItems: "center" }}>
      <AnimatedText text="How does an app get data from a server?" size={72} weight={800} align="center" lineHeight={1.15} gap={3} duration={DUR.text} delay={8} keywords={["data", "server"]} keywordTone="emerald" />
    </div>
    <div style={layer}>
      <Appear delay={62} from="down" distance={30} duration={DUR.component} style={layer}>
        <ClientDevice x={GEO.app.x} y={GEO.app.y} width={GEO.app.width} height={GEO.app.height} label="App" accent="blue" />
      </Appear>
      <Appear delay={72} from="up" distance={30} duration={DUR.component} style={layer}>
        <ServerNode x={GEO.server.x} y={GEO.server.y} width={GEO.server.width} height={GEO.server.height} label="Server" accent="emerald" />
      </Appear>
      <Connection
        points={[
          { x: GEO.app.x - GEO.app.width / 2 - 4, y: GEO.app.y },
          { x: GEO.requestLaneX, y: GEO.app.y },
          { x: GEO.requestLaneX, y: GEO.server.y - GEO.server.height / 2 - 6 },
        ]}
        start={90}
        duration={34}
        accent="blue"
        dashed
        width={7}
        arrow="end"
      />
      <QuestionMark x={GEO.requestLaneX} y={GEO.app.y + 110} delay={112} />
    </div>
  </AbsoluteFill>
);

/* ───────────────────────── Scene 2: client request ───────────────────────── */

const RequestScene: React.FC<SceneComponentProps> = () => {
  const frame = useCurrentFrame();
  const sent = 78;
  const travel = DUR.packet + 8;
  const arrived = sent + travel;
  const browserStatus: NodeStatus = frame < sent ? "active" : "loading";
  const serverStatus: NodeStatus = frame < arrived ? "idle" : "active";
  return stage(
    <>
      <Headline text="Client sends a request" sub="Client ផ្ញើ request" keywords={["request"]} />
      <div style={layer}>
        <Appear delay={16} from="down" distance={28} duration={DUR.component} style={layer}>
          <BrowserWindow x={GEO.browser.x} y={GEO.browser.y} width={GEO.browser.width} height={GEO.browser.height} url="myapp.com/users" status={browserStatus} accent="blue">
            <UserListView users={USERS} skeletonAt={34} />
          </BrowserWindow>
        </Appear>
        <Appear delay={26} from="up" distance={28} duration={DUR.component} style={layer}>
          <ServerNode x={GEO.server.x} y={GEO.server.y} width={GEO.server.width} height={GEO.server.height} label="Server" accent="emerald" status={serverStatus} />
        </Appear>
        <Connection
          points={[
            { x: GEO.browser.x - GEO.browser.width / 2, y: 500 },
            { x: GEO.requestLaneX, y: 500 },
            { x: GEO.requestLaneX, y: GEO.server.y - GEO.server.height / 2 - 6 },
          ]}
          start={sent - 8}
          duration={travel + 8}
          accent="blue"
          dashed
          width={7}
          endAt={arrived + 40}
        />
        <DataPacket
          points={[
            { x: GEO.requestLaneX, y: 500 },
            { x: GEO.requestLaneX, y: GEO.server.y - GEO.server.height / 2 - 40 },
          ]}
          start={sent}
          duration={travel}
          kind="request"
          label="GET /users"
          accent="blue"
          width={270}
          height={58}
        />
        <StatusBadge x={742} y={880} kind="success" text="Request received" size={30} delay={arrived + 4} />
      </div>
    </>,
  );
};

/* ───────────────────────── Scene 3: server processing ───────────────────────── */

const ProcessScene: React.FC<SceneComponentProps> = () => {
  const frame = useCurrentFrame();
  const sqlStart = 118;
  const sqlTravel = DUR.packet;
  const serverStatus: NodeStatus = frame < 8 ? "active" : frame < sqlStart + sqlTravel ? "loading" : "active";
  const dbStatus: NodeStatus = frame < sqlStart + sqlTravel - 4 ? "idle" : "loading";
  const chipsOut = progress(frame, 104, 10, easings.exit);
  const sqlChipIn = progress(frame, 110, 10, easings.smooth);
  return stage(
    <>
      <Headline text="Server does the work" sub="Server ដំណើរការ request" keywords={["work"]} />
      <div style={{ ...layer, opacity: 0.45 }}>
        <BrowserWindow x={GEO.browser.x} y={GEO.browser.y} width={GEO.browser.width} height={GEO.browser.height} url="myapp.com/users" status="loading" accent="blue">
          <UserListView users={USERS} skeletonAt={0} />
        </BrowserWindow>
      </div>
      <div style={layer}>
        <ServerNode x={GEO.server.x} y={GEO.server.y} width={GEO.server.width} height={GEO.server.height} label="Server" accent="emerald" status={serverStatus} />
        <Appear delay={72} from="up" distance={28} duration={DUR.component} style={layer}>
          <DatabaseNode x={GEO.db.x} y={GEO.db.y} width={GEO.db.width} height={GEO.db.height} label="Database" accent="emerald" status={dbStatus} />
        </Appear>
        <div style={{ ...layer, opacity: 1 - chipsOut }}>
          <Chip x={580} y={748} text="validate" delay={28} done={52} />
          <Chip x={830} y={748} text="query DB" delay={50} done={84} />
        </div>
        <div style={{ ...layer, opacity: sqlChipIn }}>
          <Chip x={700} y={748} text="SELECT * FROM users;" delay={110} accent="amber" size={27} />
        </div>
        <Connection
          points={[
            { x: GEO.server.x + GEO.server.width / 2 + 6, y: GEO.sqlLaneY },
            { x: GEO.db.x - GEO.db.width / 2 - 6, y: GEO.sqlLaneY },
          ]}
          start={sqlStart - 10}
          duration={sqlTravel + 10}
          accent="blue"
          dashed
          width={7}
        />
        <DataPacket
          points={[
            { x: 488, y: GEO.sqlLaneY },
            { x: 592, y: GEO.sqlLaneY },
          ]}
          start={sqlStart}
          duration={sqlTravel}
          kind="request"
          label="SQL"
          accent="blue"
          width={110}
          height={54}
        />
      </div>
    </>,
  );
};

/* ───────────────────────── Scene 4: database response ───────────────────────── */

const ROWS: (string | number)[][] = [
  [1, "Ada", "ada@example.com"],
  [2, "Linus", "linus@example.com"],
  [3, "Grace", "grace@example.com"],
];
const JSON_LINES = ["[", '  { "id": 1, "name": "Ada" },', '  { "id": 2, "name": "Linus" },', '  { "id": 3, "name": "Grace" }', "]"];

const DataScene: React.FC<SceneComponentProps> = () => {
  const frame = useCurrentFrame();
  const rowsStart = 14;
  const swap = 104;
  const tableOut = progress(frame, swap, 12, easings.exit);
  const serverStatus: NodeStatus = frame < rowsStart + DUR.packet ? "idle" : frame < swap + 30 ? "loading" : "success";
  const dbStatus: NodeStatus = frame < rowsStart ? "loading" : frame < rowsStart + DUR.packet ? "active" : "success";
  return stage(
    <>
      <Headline text="Database returns rows" sub="Database ត្រឡប់ rows" keywords={["rows"]} />
      <div style={layer}>
        <ServerNode x={GEO.server.x} y={GEO.server.y} width={GEO.server.width} height={GEO.server.height} label="Server" accent="emerald" status={serverStatus} />
        <DatabaseNode x={GEO.db.x} y={GEO.db.y} width={GEO.db.width} height={GEO.db.height} label="Database" accent="emerald" status={dbStatus} />
        <Connection
          points={[
            { x: GEO.db.x - GEO.db.width / 2 - 6, y: GEO.rowsLaneY },
            { x: GEO.server.x + GEO.server.width / 2 + 6, y: GEO.rowsLaneY },
          ]}
          start={rowsStart - 8}
          duration={DUR.packet + 8}
          accent="emerald"
          dashed
          width={7}
        />
        <DataPacket
          points={[
            { x: 592, y: GEO.rowsLaneY },
            { x: 488, y: GEO.rowsLaneY },
          ]}
          start={rowsStart}
          duration={DUR.packet}
          kind="response"
          label="ROWS"
          accent="emerald"
          width={130}
          height={54}
        />
        <div style={{ ...layer, opacity: 1 - tableOut }}>
          <DataTable x={GEO.table.x} y={GEO.table.y} width={GEO.table.width} columns={["id", "name", "email"]} columnFractions={[0.16, 0.28, 0.56]} rows={ROWS} start={rowsStart + DUR.packet} sweepAt={rowsStart + DUR.packet + 24} title="users table" />
        </div>
        <JsonCard x={GEO.table.x} y={GEO.table.y} width={GEO.table.width} lines={JSON_LINES} start={swap} lineGap={5} title="JSON response" accent="amber" />
        <DataTransform x={512} y={728} from="rows" to="JSON" start={swap - 6} duration={24} width={330} fromAccent="emerald" toAccent="amber" />
      </div>
    </>,
  );
};

/* ───────────────────────── Scene 5: client response ───────────────────────── */

const ResponseScene: React.FC<SceneComponentProps> = () => {
  const frame = useCurrentFrame();
  const sent = 18;
  const travel = DUR.packet + 8;
  const arrived = sent + travel;
  const reveal = arrived + 26;
  const browserStatus: NodeStatus = frame < arrived ? "loading" : frame < reveal + 24 ? "active" : "success";
  const serverStatus: NodeStatus = frame < sent + 6 ? "active" : "success";
  return stage(
    <>
      <Headline text="Server replies with JSON" sub="Server ឆ្លើយតបជា JSON" keywords={["JSON"]} />
      <div style={layer}>
        <BrowserWindow x={GEO.browser.x} y={GEO.browser.y} width={GEO.browser.width} height={GEO.browser.height} url="myapp.com/users" status={browserStatus} accent="blue">
          <UserListView users={USERS} skeletonAt={0} revealAt={reveal} />
        </BrowserWindow>
        <ServerNode x={GEO.server.x} y={GEO.server.y} width={GEO.server.width} height={GEO.server.height} label="Server" accent="emerald" status={serverStatus} />
        <Connection
          points={[
            { x: GEO.responseLaneX, y: GEO.server.y - GEO.server.height / 2 - 6 },
            { x: GEO.responseLaneX, y: 600 },
            { x: GEO.browser.x - GEO.browser.width / 2 - 6, y: 600 },
          ]}
          start={sent - 6}
          duration={travel + 6}
          accent="emerald"
          dashed
          width={7}
        />
        <DataPacket
          points={[
            { x: GEO.responseLaneX, y: GEO.server.y - GEO.server.height / 2 - 40 },
            { x: GEO.responseLaneX, y: 640 },
          ]}
          start={sent}
          duration={travel}
          kind="response"
          label="200 OK"
          accent="emerald"
          width={170}
          height={58}
        />
        <StatusBadge x={742} y={880} kind="success" text="200 OK + JSON" size={32} delay={arrived} />
        <DataTransform x={740} y={770} from="JSON data" to="visible UI" start={arrived + 4} duration={26} width={400} fromAccent="amber" toAccent="emerald" />
      </div>
    </>,
  );
};

/* ───────────────────────── Scene 6: takeaway ───────────────────────── */

const CYCLE = [
  { title: "Request", note: "GET /users", accent: "blue" as const },
  { title: "Process", note: "SQL query", accent: "emerald" as const },
  { title: "Response", note: "200 + JSON", accent: "amber" as const },
];

const CycleStep: React.FC<{ index: number; x: number; y: number }> = ({ index, x, y }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const theme = useTheme();
  const item = CYCLE[index];
  const a = useAccent(item.accent);
  const enter = settle(frame, fps, 14 + index * 18, DUR.component);
  // Each step lights up in turn, then all stay lit.
  const lit = progress(frame, 70 + index * 24, 10, easings.smooth);
  return (
    <div
      style={{
        position: "absolute",
        left: x - 120,
        top: y - 75,
        width: 240,
        height: 150,
        boxSizing: "border-box",
        borderRadius: 28,
        background: lit > 0.5 ? a.tint : theme.colors.surface,
        border: `4px solid ${lit > 0.5 ? a.solid : theme.colors.line}`,
        boxShadow: `0 14px 36px rgba(${theme.colors.shadow},0.08)`,
        opacity: Math.min(1, enter * 1.5),
        translate: `0px ${(1 - enter) * 24}px`,
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        gap: 4,
      }}
    >
      <Txt size={42} weight={800} align="center">
        {item.title}
      </Txt>
      <Txt mono size={26} tone="soft" weight={500} align="center">
        {item.note}
      </Txt>
    </div>
  );
};

const TakeawayScene: React.FC<SceneComponentProps> = () => {
  const frame = useCurrentFrame();
  const theme = useTheme();
  const y = 520;
  const xs = [192, 512, 832];
  const card = settle(frame, 30, 100, 24);
  return stage(
    <>
      <Headline text="One cycle, three steps" sub="មួយវដ្ត បីជំហាន" keywords={["cycle"]} />
      <div style={layer}>
        {xs.map((x, i) => (
          <CycleStep key={i} index={i} x={x} y={y} />
        ))}
        <Connection points={[{ x: 320, y }, { x: 384, y }]} start={40} duration={18} accent="blue" width={6} track={false} />
        <Connection points={[{ x: 640, y }, { x: 704, y }]} start={58} duration={18} accent="emerald" width={6} track={false} />
        {/* The cycle repeats: a thin return line under the three steps. */}
        <Connection points={[{ x: 832, y: y + 90 }, { x: 832, y: y + 130 }, { x: 192, y: y + 130 }, { x: 192, y: y + 90 }]} start={94} duration={40} accent="emerald" dashed width={5} track={false} />
        <div
          style={{
            position: "absolute",
            left: 72,
            top: 740,
            width: 880,
            boxSizing: "border-box",
            padding: "30px 40px 34px",
            borderRadius: 36,
            background: theme.colors.surface,
            border: `3px solid ${theme.colors.line}`,
            boxShadow: `0 18px 44px rgba(${theme.colors.shadow},0.09)`,
            opacity: Math.min(1, card * 1.5),
            translate: `0px ${(1 - card) * 26}px`,
          }}
        >
          <Txt size={54} weight={800} align="center" lineHeight={1.25}>
            One request in.
          </Txt>
          <Txt size={54} weight={800} align="center" lineHeight={1.25} tone="emerald">
            One response out.
          </Txt>
        </div>
      </div>
    </>,
  );
};

export const demoV2Scenes: SceneRegistry = {
  hook: HookScene,
  request: RequestScene,
  process: ProcessScene,
  data: DataScene,
  response: ResponseScene,
  takeaway: TakeawayScene,
};
