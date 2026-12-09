import React from "react";
import { AbsoluteFill } from "remotion";
import { Appear } from "../../components/animation/Appear";
import { Connection, DataPacket, StatusBadge } from "../../components/diagrams/flow";
import { BrowserWindow, ClientDevice, NodeStatus, ServerNode } from "../../components/diagrams/nodes";
import { useNarrationEvent } from "../../components/narration/NarrationContext";
import { AnimatedText } from "../../components/typography/AnimatedText";
import { Txt } from "../../components/typography/Txt";
import { useTheme } from "../../config/ThemeContext";
import { STAGE } from "../../lib/layout";
import { DUR } from "../../lib/pacing";
import type { SceneComponentProps, SceneRegistry } from "../../types/video";

/**
 * Scenes of the synthetic fixture. Every moving part is started by a narration event
 * (`useNarrationEvent`), not by a hard-coded frame; the number after `??` is only the design timing
 * used when no narration package is loaded (silent preview).
 */
const CLIENT = { x: 230, y: 600 };
const SERVER = { x: 790, y: 600 };
const NODE = { width: 280, height: 260 };
const layer: React.CSSProperties = { position: "absolute", inset: 0 };

/** Local frame an event starts at, or the fallback when the narration is not available. Never negative. */
const useStartFrame = (name: string, fallback: number): number => {
  const ev = useNarrationEvent(name);
  return ev.found ? Math.max(0, ev.localFrom) : fallback;
};

const Headline: React.FC<{ text: string; sub?: string }> = ({ text, sub }) => (
  <div style={{ position: "absolute", left: STAGE.headline.x, top: STAGE.headline.y, width: STAGE.headline.width, height: STAGE.headline.height, display: "flex", flexDirection: "column", alignItems: "center" }}>
    <AnimatedText text={text} size={60} weight={800} align="center" duration={DUR.text} gap={3} delay={6} lineHeight={1.2} />
    {sub ? (
      <Appear delay={20} from="up" distance={14} duration={DUR.text}>
        <Txt size={38} tone="soft" weight={600} align="center">
          {sub}
        </Txt>
      </Appear>
    ) : null}
  </div>
);

/** On-screen label: this video is a test, never a real narration. */
const SyntheticLabel: React.FC = () => {
  const theme = useTheme();
  return (
    <div style={{ position: "absolute", left: 0, right: 0, top: 168, display: "flex", justifyContent: "center" }}>
      <div style={{ padding: "8px 24px", borderRadius: 999, background: theme.colors.orangeTint, border: `3px solid ${theme.colors.orange}` }}>
        <Txt size={26} weight={700} mono color={theme.colors.orange}>
          SYNTHETIC FIXTURE · test tones, not real narration
        </Txt>
      </div>
    </div>
  );
};

const IntroScene: React.FC<SceneComponentProps> = () => {
  const showClient = useStartFrame("showClient", 60);
  const showServer = useStartFrame("showServer", 100);
  const sendRequest = useStartFrame("sendRequest", 130);
  const request = useNarrationEvent("sendRequest");
  const status: NodeStatus = request.started ? "loading" : "active";
  return (
    <AbsoluteFill>
      <SyntheticLabel />
      <Headline text="How does a request travel?" sub="API ដំណើរការយ៉ាងដូចម្តេច?" />
      <div style={layer}>
        <Appear delay={showClient} from="down" distance={28} duration={DUR.component} style={layer}>
          <ClientDevice x={CLIENT.x} y={CLIENT.y} {...NODE} label="Client" accent="blue" status={status} />
        </Appear>
        <Appear delay={showServer} from="up" distance={28} duration={DUR.component} style={layer}>
          <ServerNode x={SERVER.x} y={SERVER.y} {...NODE} label="Server" accent="emerald" />
        </Appear>
        <Connection points={[{ x: CLIENT.x + NODE.width / 2 + 6, y: 560 }, { x: SERVER.x - NODE.width / 2 - 6, y: 560 }]} start={sendRequest - 6} duration={26} accent="blue" dashed width={7} />
        <DataPacket points={[{ x: CLIENT.x + NODE.width / 2 + 40, y: 560 }, { x: SERVER.x - NODE.width / 2 - 70, y: 560 }]} start={sendRequest} duration={DUR.packet} kind="request" label="request" accent="blue" width={190} height={58} />
      </div>
    </AbsoluteFill>
  );
};

const ClientScene: React.FC<SceneComponentProps> = () => {
  const ask = useNarrationEvent("askBrowser");
  return (
    <AbsoluteFill>
      <SyntheticLabel />
      <Headline text="The client asks" sub="Browser ជា Client" />
      <div style={layer}>
        <Appear delay={10} from="down" distance={28} duration={DUR.component} style={layer}>
          <BrowserWindow x={540} y={640} width={520} height={360} url="myapp.com/users" status={ask.active ? "loading" : "active"} accent="blue">
            <div style={{ padding: 24 }}>
              <Txt size={32} tone="soft" mono>
                {ask.active ? "waiting for the server…" : "ready"}
              </Txt>
            </div>
          </BrowserWindow>
        </Appear>
      </div>
    </AbsoluteFill>
  );
};

const ServerScene: React.FC<SceneComponentProps> = () => {
  const works = useNarrationEvent("serverWorks");
  const respond = useNarrationEvent("sendResponse");
  const sendResponse = useStartFrame("sendResponse", 150);
  const status: NodeStatus = respond.started ? "success" : works.started ? "loading" : "idle";
  return (
    <AbsoluteFill>
      <SyntheticLabel />
      <Headline text="The server answers" sub="Server ទទួល request" />
      <div style={layer}>
        <ClientDevice x={CLIENT.x} y={CLIENT.y} {...NODE} label="Client" accent="blue" status={respond.started ? "active" : "idle"} />
        <ServerNode x={SERVER.x} y={SERVER.y} {...NODE} label="Server" accent="emerald" status={status} />
        <Connection points={[{ x: SERVER.x - NODE.width / 2 - 6, y: 640 }, { x: CLIENT.x + NODE.width / 2 + 6, y: 640 }]} start={sendResponse - 6} duration={26} accent="teal" width={7} />
        <DataPacket points={[{ x: SERVER.x - NODE.width / 2 - 40, y: 640 }, { x: CLIENT.x + NODE.width / 2 + 70, y: 640 }]} start={sendResponse} duration={DUR.packet} kind="response" label="200 OK" width={190} height={58} />
      </div>
    </AbsoluteFill>
  );
};

const WrapScene: React.FC<SceneComponentProps> = () => {
  const closing = useStartFrame("closing", 30);
  return (
    <AbsoluteFill>
      <SyntheticLabel />
      <Headline text="One request, one response" />
      <div style={layer}>
        <StatusBadge x={540} y={640} kind="success" text="Pipeline check complete" size={40} delay={closing} />
      </div>
    </AbsoluteFill>
  );
};

export const fixtureScenes: SceneRegistry = {
  intro: IntroScene,
  client: ClientScene,
  server: ServerScene,
  wrap: WrapScene,
};
