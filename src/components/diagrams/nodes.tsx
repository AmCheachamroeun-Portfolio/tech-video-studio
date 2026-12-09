import React from "react";
import { useCurrentFrame } from "remotion";
import { useTheme } from "../../config/ThemeContext";
import { USER_LIST } from "../../lib/layout";
import type { AccentName } from "../../types/theme";
import { Txt } from "../typography/Txt";
import { CodeHighlight, CodeHighlightProps } from "../typography/CodeHighlight";
import {
  CacheIllustration,
  CheckIcon,
  CloudIllustration,
  ContainerIllustration,
  CrossIcon,
  DatabaseIllustration,
  DocumentIllustration,
  IllustrationProps,
  LaptopIllustration,
  MobileIllustration,
  NetworkIllustration,
  QueueIllustration,
  ServerIllustration,
  TokenIllustration,
  useAccent,
} from "./illustrations";

export type NodeStatus = "idle" | "active" | "loading" | "success" | "error";

export type BaseNodeProps = {
  /** Centre of the node on the canvas, in px. */
  x: number;
  y: number;
  width?: number;
  height?: number;
  label?: string;
  sublabel?: string;
  accent?: AccentName;
  status?: NodeStatus;
  style?: React.CSSProperties;
};

/** Small ring spinner. Rotation is derived from the frame, never from CSS animation. */
export const Spinner: React.FC<{ size?: number; color?: string; stroke?: number }> = ({
  size = 44,
  color,
  stroke = 6,
}) => {
  const frame = useCurrentFrame();
  const theme = useTheme();
  const c = color ?? theme.colors.blue;
  const r = (size - stroke) / 2;
  return (
    <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} style={{ rotate: `${frame * 12}deg` }}>
      <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke={theme.colors.line} strokeWidth={stroke} />
      <circle
        cx={size / 2}
        cy={size / 2}
        r={r}
        fill="none"
        stroke={c}
        strokeWidth={stroke}
        strokeLinecap="round"
        strokeDasharray={`${r * 2.2} ${r * 6}`}
      />
    </svg>
  );
};

/** Compact status marker (check, cross or spinner) used on node corners. */
export const StatusDot: React.FC<{ status: NodeStatus; accent: string }> = ({ status, accent }) => {
  const theme = useTheme();
  if (status === "idle" || status === "active") {
    return null;
  }
  const ok = status === "success";
  const bg = status === "loading" ? theme.colors.surface : ok ? theme.colors.success : theme.colors.error;
  return (
    <div
      style={{
        position: "absolute",
        top: -22,
        right: -22,
        width: 60,
        height: 60,
        borderRadius: 30,
        background: bg,
        border: `3px solid ${status === "loading" ? theme.colors.line : bg}`,
        color: theme.colors.surface,
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        boxShadow: "0 8px 20px rgba(23,55,46,0.14)",
      }}
    >
      {status === "loading" ? (
        <Spinner size={34} color={accent} stroke={5} />
      ) : ok ? (
        <CheckIcon size={34} />
      ) : (
        <CrossIcon size={34} />
      )}
    </div>
  );
};

const useBorderColor = (status: NodeStatus, accentSolid: string): string => {
  const { colors } = useTheme();
  switch (status) {
    case "success":
      return colors.success;
    case "error":
      return colors.error;
    case "idle":
      return colors.line;
    default:
      return accentSolid;
  }
};

export const NodeCard: React.FC<
  BaseNodeProps & { illustration: React.FC<IllustrationProps>; defaultLabel: string; defaultAccent: AccentName }
> = ({
  x,
  y,
  width = 280,
  height = 260,
  label,
  sublabel,
  accent,
  status = "idle",
  style,
  illustration: Illustration,
  defaultLabel,
  defaultAccent,
}) => {
  const frame = useCurrentFrame();
  const theme = useTheme();
  const a = useAccent(accent ?? defaultAccent);
  const border = useBorderColor(status, a.solid);
  const highlighted = status !== "idle";
  return (
    <div
      style={{
        position: "absolute",
        left: x - width / 2,
        top: y - height / 2,
        width,
        height,
        borderRadius: 32,
        background: theme.colors.surface,
        border: `4px solid ${border}`,
        boxShadow: highlighted ? `0 18px 44px rgba(23,55,46,0.10)` : "0 12px 32px rgba(23,55,46,0.06)",
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        gap: 6,
        ...style,
      }}
    >
      <Illustration size={Math.min(width, height) * 0.5} accent={accent ?? defaultAccent} active={status !== "idle"} frame={frame} />
      <Txt size={38} weight={700} align="center">
        {label ?? defaultLabel}
      </Txt>
      {sublabel ? (
        <Txt size={28} tone="soft" align="center" weight={500} style={{ marginTop: -4 }}>
          {sublabel}
        </Txt>
      ) : null}
      <StatusDot status={status} accent={a.solid} />
    </div>
  );
};

const makeNode = (
  illustration: React.FC<IllustrationProps>,
  defaultLabel: string,
  defaultAccent: AccentName,
): React.FC<BaseNodeProps> => {
  const Node: React.FC<BaseNodeProps> = (props) => (
    <NodeCard {...props} illustration={illustration} defaultLabel={defaultLabel} defaultAccent={defaultAccent} />
  );
  Node.displayName = `${defaultLabel.replace(/\s/g, "")}Node`;
  return Node;
};

export const ServerNode = makeNode(ServerIllustration, "Server", "blue");
export const DatabaseNode = makeNode(DatabaseIllustration, "Database", "teal");
export const ClientDevice = makeNode(LaptopIllustration, "Client", "blue");
export const MobileDevice = makeNode(MobileIllustration, "Mobile", "teal");
export const CloudService = makeNode(CloudIllustration, "Cloud", "blue");
export const CacheNode = makeNode(CacheIllustration, "Cache", "orange");
export const MessageQueue = makeNode(QueueIllustration, "Queue", "orange");
export const ContainerNode = makeNode(ContainerIllustration, "Container", "blue");
export const NetworkNode = makeNode(NetworkIllustration, "Node", "teal");
export const FileDocument = makeNode(DocumentIllustration, "File", "blue");
export const AuthToken = makeNode(TokenIllustration, "Token", "orange");

export type HttpMethod = "GET" | "POST" | "PUT" | "PATCH" | "DELETE";

export type ApiEndpointProps = Omit<BaseNodeProps, "label" | "sublabel" | "height"> & {
  method?: HttpMethod;
  path: string;
  height?: number;
};

/** Pill showing an HTTP method and path, e.g. GET /users. */
export const ApiEndpoint: React.FC<ApiEndpointProps> = ({
  x,
  y,
  width = 560,
  height = 120,
  method = "GET",
  path,
  accent = "blue",
  status = "idle",
  style,
}) => {
  const theme = useTheme();
  const a = useAccent(accent);
  const border = useBorderColor(status, a.solid);
  return (
    <div
      style={{
        position: "absolute",
        left: x - width / 2,
        top: y - height / 2,
        width,
        height,
        borderRadius: height / 2,
        background: theme.colors.surface,
        border: `4px solid ${border}`,
        boxShadow: "0 12px 32px rgba(23,55,46,0.07)",
        display: "flex",
        alignItems: "center",
        gap: 22,
        padding: "0 22px",
        ...style,
      }}
    >
      <div
        style={{
          background: a.solid,
          color: theme.colors.surface,
          borderRadius: height / 2 - 14,
          height: height - 28,
          padding: "0 28px",
          display: "flex",
          alignItems: "center",
          fontFamily: theme.fonts.mono,
          fontWeight: 700,
          fontSize: 36,
        }}
      >
        {method}
      </div>
      <Txt mono size={38} weight={600}>
        {path}
      </Txt>
      <StatusDot status={status} accent={a.solid} />
    </div>
  );
};

export type BrowserWindowProps = Omit<BaseNodeProps, "label" | "sublabel"> & {
  url?: string;
  children?: React.ReactNode;
};

/**
 * Browser chrome with a URL bar. Children render in the page area.
 * There is no `overflow: hidden`: size the window with `browserHeightFor(rows)` (lib/layout) so
 * the content always fits, and any mistake shows up instead of being cropped away.
 */
export const BrowserWindow: React.FC<BrowserWindowProps> = ({
  x,
  y,
  width = 760,
  height = 360,
  url = "app.example.com",
  accent = "blue",
  status = "idle",
  style,
  children,
}) => {
  const theme = useTheme();
  const a = useAccent(accent);
  const border = useBorderColor(status, a.solid);
  const radius = 28;
  return (
    <div
      style={{
        position: "absolute",
        left: x - width / 2,
        top: y - height / 2,
        width,
        height,
        boxSizing: "border-box",
        borderRadius: radius,
        background: theme.colors.surface,
        border: `${USER_LIST.border}px solid ${border}`,
        boxShadow: `0 18px 44px rgba(${theme.colors.shadow},0.09)`,
        display: "flex",
        flexDirection: "column",
        ...style,
      }}
    >
      <div
        style={{
          height: USER_LIST.chrome,
          flexShrink: 0,
          boxSizing: "border-box",
          background: theme.colors.backgroundAlt,
          borderBottom: `3px solid ${theme.colors.line}`,
          borderRadius: `${radius - USER_LIST.border}px ${radius - USER_LIST.border}px 0 0`,
          display: "flex",
          alignItems: "center",
          gap: 12,
          padding: "0 26px",
        }}
      >
        {[theme.colors.amber, theme.colors.line, theme.colors.line].map((c, i) => (
          <div key={i} style={{ width: 16, height: 16, borderRadius: 8, background: c }} />
        ))}
        <div
          style={{
            marginLeft: 14,
            flex: 1,
            height: 44,
            borderRadius: 22,
            background: theme.colors.surface,
            display: "flex",
            alignItems: "center",
            padding: "0 22px",
          }}
        >
          <Txt mono size={26} tone="soft" weight={500}>
            {url}
          </Txt>
        </div>
      </div>
      <div style={{ flex: 1, minHeight: 0, position: "relative", padding: USER_LIST.padding }}>{children}</div>
      <StatusDot status={status} accent={a.solid} />
    </div>
  );
};

export type TerminalProps = Omit<BaseNodeProps, "label" | "sublabel"> & {
  /** Lines starting with "$ " are typed out; other lines appear whole after the previous line. */
  lines: string[];
  /** Frame (inside the Sequence) where typing begins. */
  start?: number;
  charsPerFrame?: number;
  title?: string;
  fontSize?: number;
};

/** Dark terminal. Typing progress is a pure function of the frame. */
export const Terminal: React.FC<TerminalProps> = ({
  x,
  y,
  width = 820,
  height = 380,
  lines,
  start = 0,
  charsPerFrame = 1.1,
  title = "terminal",
  fontSize = 32,
  style,
}) => {
  const frame = useCurrentFrame();
  const theme = useTheme();
  let cursor = start;
  const rendered = lines.map((line, i) => {
    const isCommand = line.startsWith("$ ");
    const duration = isCommand ? Math.ceil(line.length / charsPerFrame) : 6;
    const lineStart = cursor;
    cursor += duration + (isCommand ? 10 : 2);
    const visible = isCommand
      ? Math.max(0, Math.min(line.length, Math.floor((frame - lineStart) * charsPerFrame)))
      : frame >= lineStart
        ? line.length
        : 0;
    const showCursor = isCommand && frame >= lineStart && frame < lineStart + duration + 10;
    return { i, line, visible, isCommand, showCursor };
  });
  return (
    <div
      style={{
        position: "absolute",
        left: x - width / 2,
        top: y - height / 2,
        width,
        height,
        borderRadius: 28,
        background: theme.colors.ink,
        boxShadow: "0 18px 44px rgba(23,55,46,0.18)",
        overflow: "hidden",
        ...style,
      }}
    >
      <div style={{ height: 64, display: "flex", alignItems: "center", gap: 10, padding: "0 24px", background: "#252A31" }}>
        {[theme.colors.orange, "#6B7480", theme.colors.teal].map((c, i) => (
          <div key={i} style={{ width: 14, height: 14, borderRadius: 7, background: c }} />
        ))}
        <Txt mono size={24} color="#9AA3AF" weight={500} style={{ marginLeft: 12 }}>
          {title}
        </Txt>
      </div>
      <div style={{ padding: "22px 28px", fontFamily: theme.fonts.mono, fontSize, lineHeight: 1.6 }}>
        {rendered.map(({ i, line, visible, isCommand, showCursor }) => (
          <div key={i} style={{ whiteSpace: "pre", height: fontSize * 1.6, color: isCommand ? "#FFFFFF" : "#9AA3AF" }}>
            {isCommand ? <span style={{ color: theme.colors.teal, fontWeight: 700 }}>$ </span> : null}
            {line.slice(isCommand ? 2 : 0, visible)}
            {showCursor ? <span style={{ color: theme.colors.orange }}>▌</span> : null}
          </div>
        ))}
      </div>
    </div>
  );
};

export type CodeEditorProps = Omit<BaseNodeProps, "label" | "sublabel"> &
  Pick<CodeHighlightProps, "code" | "language" | "highlights" | "fontSize"> & { fileName?: string };

/** Light code editor window with a file tab and line-highlighted code. */
export const CodeEditor: React.FC<CodeEditorProps> = ({
  x,
  y,
  width = 840,
  height = 420,
  code,
  language = "ts",
  highlights,
  fontSize = 32,
  fileName = "index.ts",
  accent = "blue",
  style,
}) => {
  const theme = useTheme();
  const a = useAccent(accent);
  return (
    <div
      style={{
        position: "absolute",
        left: x - width / 2,
        top: y - height / 2,
        width,
        height,
        borderRadius: 28,
        background: theme.colors.surface,
        border: `4px solid ${theme.colors.line}`,
        boxShadow: "0 18px 44px rgba(23,55,46,0.08)",
        overflow: "hidden",
        ...style,
      }}
    >
      <div style={{ height: 70, background: theme.colors.backgroundAlt, display: "flex", alignItems: "flex-end", padding: "0 24px" }}>
        <div
          style={{
            background: theme.colors.surface,
            borderTop: `5px solid ${a.solid}`,
            borderRadius: "14px 14px 0 0",
            padding: "10px 26px",
          }}
        >
          <Txt mono size={26} weight={600}>
            {fileName}
          </Txt>
        </div>
      </div>
      <div style={{ padding: "22px 32px" }}>
        <CodeHighlight code={code} language={language} highlights={highlights} fontSize={fontSize} />
      </div>
    </div>
  );
};
