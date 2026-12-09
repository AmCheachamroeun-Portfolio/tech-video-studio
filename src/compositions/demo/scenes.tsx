import React from "react";
import { AbsoluteFill, Sequence, useCurrentFrame } from "remotion";
import { Appear } from "../../components/animation/Appear";
import { Camera } from "../../components/animation/Camera";
import { DataTransform, RequestResponse, StatusBadge } from "../../components/diagrams/flow";
import { BrowserWindow, DatabaseNode, ServerNode } from "../../components/diagrams/nodes";
import { useAccent } from "../../components/diagrams/illustrations";
import { ComparisonLayout } from "../../components/layouts/ComparisonLayout";
import { SummaryList, Takeaway } from "../../components/layouts/Closing";
import { useSafeArea } from "../../components/layouts/SafeArea";
import { AnimatedText } from "../../components/typography/AnimatedText";
import { KeywordChips, TopicTitle } from "../../components/typography/Educational";
import { Txt } from "../../components/typography/Txt";
import { useTheme } from "../../config/ThemeContext";
import { easings, progress } from "../../lib/animation";
import type { SceneComponentProps, SceneRegistry } from "../../types/video";

const Centered: React.FC<{ children: React.ReactNode; offsetY?: number }> = ({ children, offsetY = 0 }) => {
  const s = useSafeArea();
  return (
    <AbsoluteFill
      style={{
        paddingTop: s.top,
        paddingBottom: s.bottom,
        alignItems: "center",
        justifyContent: "center",
        translate: `0px ${offsetY}px`,
      }}
    >
      {children}
    </AbsoluteFill>
  );
};

const TitleScene: React.FC<SceneComponentProps> = () => (
  <Centered>
    <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 64 }}>
      <TopicTitle
        eyebrow="TECH VIDEO STUDIO"
        title="How an API Request Works"
        subtitle="API ដំណើរការយ៉ាងដូចម្តេច?"
        keywords={["API"]}
        delay={4}
      />
      <KeywordChips keywords={["Request", "Server", "Response"]} delay={34} />
    </div>
  </Centered>
);

type Phase = { from: number; to: number; text: string; keywords: string[] };

const PHASES: Phase[] = [
  { from: 0, to: 48, text: "Client sends a request", keywords: ["request"] },
  { from: 48, to: 102, text: "Server queries the database", keywords: ["database"] },
  { from: 102, to: 132, text: "Database returns the data", keywords: ["data"] },
  { from: 132, to: 220, text: "Server replies with JSON", keywords: ["JSON"] },
];

const PhaseTitle: React.FC = () => {
  const s = useSafeArea();
  return (
    <div style={{ position: "absolute", top: s.top + 30, left: 0, right: 0, display: "flex", justifyContent: "center" }}>
      {PHASES.map((phase) => (
        <Sequence key={phase.text} from={phase.from} durationInFrames={phase.to - phase.from} layout="none">
          <div style={{ position: "absolute", width: 920 }}>
            <PhaseText text={phase.text} keywords={phase.keywords} last={phase.to - phase.from} />
          </div>
        </Sequence>
      ))}
    </div>
  );
};

const PhaseText: React.FC<{ text: string; keywords: string[]; last: number }> = ({ text, keywords, last }) => {
  const frame = useCurrentFrame();
  const out = progress(frame, last - 8, 8, easings.exit);
  return (
    <div style={{ opacity: 1 - out, translate: `0px ${-18 * out}px` }}>
      <AnimatedText text={text} size={72} weight={800} align="center" gap={2} duration={14} keywords={keywords} />
    </div>
  );
};

const ResultRows: React.FC<{ delay: number }> = ({ delay }) => {
  const theme = useTheme();
  const a = useAccent("teal");
  const names = ["Ada", "Linus", "Grace"];
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
      {names.map((name, i) => (
        <Appear key={name} delay={delay + i * 5} from="up" distance={16}>
          <div style={{ display: "flex", alignItems: "center", gap: 18, background: theme.colors.backgroundAlt, borderRadius: 18, padding: "8px 18px" }}>
            <div style={{ width: 36, height: 36, borderRadius: 18, background: a.solid }} />
            <Txt size={36} weight={700}>
              {name}
            </Txt>
          </div>
        </Appear>
      ))}
    </div>
  );
};

const SkeletonRows: React.FC<{ hideAt: number }> = ({ hideAt }) => {
  const frame = useCurrentFrame();
  const theme = useTheme();
  const gone = progress(frame, hideAt, 8, easings.exit);
  return (
    <div style={{ position: "absolute", left: 28, right: 28, top: 28, display: "flex", flexDirection: "column", gap: 14, opacity: 1 - gone }}>
      {[0.8, 0.55, 0.7].map((w, i) => (
        <div key={i} style={{ height: 40, width: `${w * 100}%`, borderRadius: 14, background: theme.colors.inkTint }} />
      ))}
    </div>
  );
};

const FlowScene: React.FC<SceneComponentProps> = () => {
  const frame = useCurrentFrame();
  const browser = { x: 540, y: 520 };
  const server = { x: 270, y: 980 };
  const db = { x: 810, y: 980 };
  const serverStatus = frame < 18 ? "idle" : frame < 48 ? "active" : frame < 102 ? "loading" : frame < 150 ? "active" : "success";
  const dbStatus = frame < 66 ? "idle" : frame < 104 ? "loading" : frame < 128 ? "success" : "idle";
  const browserStatus = frame < 24 ? "idle" : frame < 156 ? "loading" : "success";
  return (
    <AbsoluteFill>
      <PhaseTitle />
      <Camera from={{ scale: 1, y: 0 }} to={{ scale: 1.045, y: -12 }} duration={200} originX={540} originY={760}>
        <Appear delay={0} from="down" distance={40} style={{ position: "absolute", inset: 0 }}>
          <BrowserWindow x={browser.x} y={browser.y} width={760} height={290} url="app.example.com/users" status={browserStatus} accent="blue">
            <SkeletonRows hideAt={150} />
            <div style={{ position: "absolute", left: 28, top: 28 }}>
              <ResultRows delay={152} />
            </div>
          </BrowserWindow>
        </Appear>
        <Appear delay={4} from="up" distance={40} style={{ position: "absolute", inset: 0 }}>
          <ServerNode x={server.x} y={server.y} label="Server" sublabel="REST API" status={serverStatus} accent="blue" />
        </Appear>
        <Appear delay={8} from="up" distance={40} style={{ position: "absolute", inset: 0 }}>
          <DatabaseNode x={db.x} y={db.y} label="Database" sublabel="users table" status={dbStatus} accent="teal" />
        </Appear>

        {/* Browser <-> Server: request goes out at 18, response comes back at 132 after the database work. */}
        <RequestResponse
          from={{ x: 345, y: 668 }}
          to={{ x: 345, y: 846 }}
          start={18}
          travel={26}
          wait={88}
          gap={110}
          requestLabel="GET"
          responseLabel="200"
        />
        {/* Server <-> Database */}
        <RequestResponse
          from={{ x: 432, y: 940 }}
          to={{ x: 648, y: 940 }}
          start={52}
          travel={22}
          wait={28}
          gap={80}
          requestLabel="SQL"
          responseLabel="ROWS"
        />
        <DataTransform x={725} y={1182} from="SELECT * FROM users" to="rows → JSON" start={68} duration={34} width={500} />
        <StatusBadge x={745} y={760} kind="success" text="200 OK" delay={156} />
      </Camera>
    </AbsoluteFill>
  );
};

const CompareScene: React.FC<SceneComponentProps> = () => {
  const s = useSafeArea();
  return (
    <AbsoluteFill style={{ alignItems: "center" }}>
      <div style={{ position: "absolute", top: s.top + 20, width: 920, display: "flex", flexDirection: "column", alignItems: "center", gap: 6 }}>
        <AnimatedText text="Two ways to call a service" size={72} weight={800} align="center" duration={16} />
        <Appear delay={14}>
          <Txt size={46} tone="soft" weight={600} align="center">
            វិធីពីរដើម្បីហៅ Service
          </Txt>
        </Appear>
      </div>
      <div style={{ position: "absolute", top: s.top + 280 }}>
        <ComparisonLayout
          left={{ title: "REST", subtitle: "Resources", accent: "blue" }}
          right={{ title: "gRPC", subtitle: "Contracts", accent: "teal" }}
          rows={[
            { label: "Format", left: "JSON", right: "Protobuf" },
            { label: "Transport", left: "HTTP", right: "HTTP/2" },
            { label: "Best for", left: "Public APIs", right: "Internal services" },
          ]}
          delay={6}
          rowGap={13}
        />
      </div>
    </AbsoluteFill>
  );
};

const TakeawayScene: React.FC<SceneComponentProps> = () => (
  <Centered offsetY={-20}>
    <div style={{ display: "flex", flexDirection: "column", gap: 56, alignItems: "center" }}>
      <Takeaway text="One request in, one response out." keywords={["request", "response"]} accent="orange" delay={6} />
      <SummaryList items={["Client asks", "Server works", "Data returns"]} delay={26} gap={9} />
    </div>
  </Centered>
);

export const demoScenes: SceneRegistry = {
  title: TitleScene,
  flow: FlowScene,
  compare: CompareScene,
  takeaway: TakeawayScene,
};
