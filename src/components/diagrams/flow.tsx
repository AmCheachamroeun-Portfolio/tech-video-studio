import React from "react";
import { interpolateColors, useCurrentFrame, useVideoConfig } from "remotion";
import { useTheme } from "../../config/ThemeContext";
import { easings, EasingFn, Point, pointAlong, pointsToPath, progress, settle } from "../../lib/animation";
import type { AccentName } from "../../types/theme";
import { Txt } from "../typography/Txt";
import { CheckIcon, CrossIcon, useAccent } from "./illustrations";
import { Spinner } from "./nodes";

export type ConnectionProps = {
  points: Point[];
  /** Frame where the line starts drawing. */
  start?: number;
  duration?: number;
  accent?: AccentName;
  width?: number;
  arrow?: "end" | "start" | "both" | "none";
  dashed?: boolean;
  /** Draw a faint full-length track before the coloured line arrives. */
  track?: boolean;
  /** Frame where the line fades away. Omit to keep it. */
  endAt?: number;
};

const Arrowhead: React.FC<{ at: Point & { angle: number }; color: string; size: number; opacity: number }> = ({
  at,
  color,
  size,
  opacity,
}) => (
  <polygon
    points={`${size},0 ${-size * 0.7},${size * 0.85} ${-size * 0.7},${-size * 0.85}`}
    fill={color}
    opacity={opacity}
    transform={`translate(${at.x} ${at.y}) rotate(${at.angle})`}
  />
);

/**
 * Animated connection line with optional arrowheads.
 * Uses pathLength normalisation so the draw-on effect is exact for any geometry.
 */
export const Connection: React.FC<ConnectionProps> = ({
  points,
  start = 0,
  duration = 24,
  accent = "blue",
  width = 8,
  arrow = "end",
  dashed = false,
  track = true,
  endAt,
}) => {
  const frame = useCurrentFrame();
  const { width: w, height: h } = useVideoConfig();
  const theme = useTheme();
  const a = useAccent(accent);
  const p = progress(frame, start, duration, easings.inOut);
  const fadeOut = endAt === undefined ? 0 : progress(frame, endAt, 12, easings.exit);
  const trackOpacity = track ? progress(frame, Math.max(0, start - 8), 10) : 0;
  const head = pointAlong(points, 1);
  const tail = pointAlong(points.slice().reverse(), 1);
  const arrowOpacity = progress(frame, start + duration * 0.8, Math.max(4, duration * 0.2), easings.smooth);
  const d = pointsToPath(points);
  return (
    <svg
      width={w}
      height={h}
      viewBox={`0 0 ${w} ${h}`}
      style={{ position: "absolute", inset: 0, overflow: "visible", opacity: 1 - fadeOut }}
    >
      <path
        d={d}
        fill="none"
        stroke={theme.colors.line}
        strokeWidth={width}
        strokeLinecap="round"
        strokeLinejoin="round"
        opacity={trackOpacity}
        strokeDasharray={dashed ? `${width * 1.6} ${width * 2}` : undefined}
      />
      <path
        d={d}
        fill="none"
        stroke={a.solid}
        strokeWidth={width}
        strokeLinecap="round"
        strokeLinejoin="round"
        pathLength={1}
        strokeDasharray={dashed ? undefined : "1 1"}
        strokeDashoffset={dashed ? undefined : 1 - p}
        opacity={dashed ? p : 1}
      />
      {arrow === "end" || arrow === "both" ? (
        <Arrowhead at={{ ...head }} color={a.solid} size={width * 2.4} opacity={arrowOpacity} />
      ) : null}
      {arrow === "start" || arrow === "both" ? (
        <Arrowhead at={{ ...tail }} color={a.solid} size={width * 2.4} opacity={arrowOpacity} />
      ) : null}
    </svg>
  );
};

export type PacketKind = "request" | "response" | "data" | "token" | "error";

export type DataPacketProps = {
  points: Point[];
  start: number;
  duration: number;
  kind?: PacketKind;
  /** Short mono text inside the packet, e.g. "GET" or "200". */
  label?: string;
  accent?: AccentName;
  width?: number;
  height?: number;
  easing?: EasingFn;
  /** Keep the packet visible after it arrives. */
  stay?: boolean;
  trail?: boolean;
};

/** A packet that travels along a polyline. Position is a pure function of the frame. */
export const DataPacket: React.FC<DataPacketProps> = ({
  points,
  start,
  duration,
  kind = "data",
  label,
  accent,
  width = 128,
  height = 76,
  easing = easings.inOut,
  stay = false,
  trail = true,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const theme = useTheme();
  const resolvedAccent: AccentName =
    accent ?? (kind === "request" ? "blue" : kind === "response" ? "teal" : kind === "token" ? "orange" : "ink");
  const a = useAccent(resolvedAccent);
  const color = kind === "error" ? theme.colors.error : a.solid;
  const t = progress(frame, start, duration, easing);
  const appear = settle(frame, fps, start - 4, 14);
  const gone = stay ? 0 : progress(frame, start + duration, 8, easings.exit);
  if (frame < start - 4 || (!stay && gone >= 1)) {
    return null;
  }
  const renderAt = (tt: number, opacity: number, key: string, showLabel: boolean) => {
    const pos = pointAlong(points, tt);
    return (
      <div
        key={key}
        style={{
          position: "absolute",
          left: pos.x - width / 2,
          top: pos.y - height / 2,
          width,
          height,
          borderRadius: kind === "token" ? height / 2 : 20,
          background: color,
          color: theme.colors.surface,
          opacity,
          scale: 0.6 + 0.4 * appear + (t >= 1 && !stay ? 0.15 * gone : 0),
          boxShadow: showLabel ? "0 12px 26px rgba(23,55,46,0.18)" : "none",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          fontFamily: theme.fonts.mono,
          fontWeight: 700,
          fontSize: 34,
        }}
      >
        {showLabel ? label : null}
      </div>
    );
  };
  const main = renderAt(t, (1 - gone) * Math.min(1, appear * 1.4), "main", true);
  const ghosts = trail
    ? [0.07, 0.14].map((lag, i) =>
        t > lag && t < 1
          ? renderAt(t - lag, 0.22 - i * 0.08, `g${i}`, false)
          : null,
      )
    : [];
  return (
    <>
      {ghosts}
      {main}
    </>
  );
};

export type RequestResponseProps = {
  from: Point;
  to: Point;
  start?: number;
  /** Frames for each leg. */
  travel?: number;
  /** Frames the receiver spends processing before replying. */
  wait?: number;
  requestLabel?: string;
  responseLabel?: string;
  /** Distance between the two lanes, px. */
  gap?: number;
  responseKind?: PacketKind;
};

/** Request lane out, response lane back, each with a packet. */
export const RequestResponse: React.FC<RequestResponseProps> = ({
  from,
  to,
  start = 0,
  travel = 26,
  wait = 20,
  requestLabel = "GET",
  responseLabel = "200",
  gap = 120,
  responseKind = "response",
}) => {
  const dx = to.x - from.x;
  const dy = to.y - from.y;
  const len = Math.hypot(dx, dy) || 1;
  const nx = (-dy / len) * (gap / 2);
  const ny = (dx / len) * (gap / 2);
  const req = [
    { x: from.x + nx, y: from.y + ny },
    { x: to.x + nx, y: to.y + ny },
  ];
  const res = [
    { x: to.x - nx, y: to.y - ny },
    { x: from.x - nx, y: from.y - ny },
  ];
  const resStart = start + travel + wait;
  return (
    <>
      <Connection points={req} start={start} duration={travel} accent="blue" />
      <DataPacket points={req} start={start} duration={travel} kind="request" label={requestLabel} />
      <Connection points={res} start={resStart} duration={travel} accent={responseKind === "error" ? "orange" : "teal"} />
      <DataPacket points={res} start={resStart} duration={travel} kind={responseKind} label={responseLabel} />
    </>
  );
};

export type StatusBadgeProps = {
  x: number;
  y: number;
  kind: "success" | "error" | "loading" | "info";
  text: string;
  delay?: number;
  size?: number;
};

/** Success / error / loading pill that pops in at `delay`. */
export const StatusBadge: React.FC<StatusBadgeProps> = ({ x, y, kind, text, delay = 0, size = 44 }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const theme = useTheme();
  const enter = settle(frame, fps, delay, 18);
  const bg =
    kind === "success" ? theme.colors.success : kind === "error" ? theme.colors.error : kind === "info" ? theme.colors.blue : theme.colors.surface;
  const fg = kind === "loading" ? theme.colors.ink : theme.colors.surface;
  return (
    <div
      style={{
        position: "absolute",
        left: x,
        top: y,
        translate: "-50% -50%",
        scale: 0.7 + 0.3 * enter,
        opacity: Math.min(1, enter * 1.5),
        display: "flex",
        alignItems: "center",
        gap: 14,
        padding: "14px 30px 14px 22px",
        borderRadius: 999,
        background: bg,
        color: fg,
        border: kind === "loading" ? `3px solid ${theme.colors.line}` : "none",
        boxShadow: "0 12px 28px rgba(23,55,46,0.14)",
        whiteSpace: "nowrap",
      }}
    >
      {kind === "success" ? <CheckIcon size={size} /> : kind === "error" ? <CrossIcon size={size} /> : kind === "loading" ? <Spinner size={size} /> : null}
      <Txt size={size} weight={700} color={fg} mono>
        {text}
      </Txt>
    </div>
  );
};

export type DataTransformProps = {
  x: number;
  y: number;
  from: string;
  to: string;
  start: number;
  duration?: number;
  fromAccent?: AccentName;
  toAccent?: AccentName;
  width?: number;
};

/** One chip that visibly turns `from` into `to` (for example a SQL row into JSON). */
export const DataTransform: React.FC<DataTransformProps> = ({
  x,
  y,
  from,
  to,
  start,
  duration = 30,
  fromAccent = "teal",
  toAccent = "blue",
  width = 520,
}) => {
  const frame = useCurrentFrame();
  const theme = useTheme();
  const a = useAccent(fromAccent);
  const b = useAccent(toAccent);
  const p = progress(frame, start, duration, easings.inOut);
  const appear = progress(frame, Math.max(0, start - 14), 14, easings.smooth);
  const sweep = p * (width + 80) - 40;
  const border = interpolateColors(p, [0, 1], [a.solid, b.solid]);
  const fill = interpolateColors(p, [0, 1], [a.tint, b.tint]);
  return (
    <div
      style={{
        position: "absolute",
        left: x - width / 2,
        top: y - 56,
        width,
        height: 112,
        borderRadius: 28,
        background: fill,
        border: `4px solid ${border}`,
        overflow: "hidden",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        boxShadow: "0 10px 26px rgba(23,55,46,0.07)",
        opacity: appear,
        translate: `0px ${(1 - appear) * 20}px`,
      }}
    >
      <div style={{ position: "absolute", opacity: 1 - Math.min(1, p * 2.2) }}>
        <Txt mono size={34} weight={600}>
          {from}
        </Txt>
      </div>
      <div style={{ position: "absolute", opacity: Math.max(0, p * 2.2 - 1.2) }}>
        <Txt mono size={34} weight={600}>
          {to}
        </Txt>
      </div>
      <div
        style={{
          position: "absolute",
          top: 0,
          bottom: 0,
          left: sweep,
          width: 6,
          background: theme.colors.ink,
          opacity: p > 0 && p < 1 ? 0.55 : 0,
        }}
      />
    </div>
  );
};

export type ProcessingTask = { label: string; durationFrames: number };

export type ProcessingLanesProps = {
  x: number;
  y: number;
  width?: number;
  mode: "sequential" | "parallel";
  tasks: ProcessingTask[];
  start?: number;
  laneHeight?: number;
  accent?: AccentName;
};

/**
 * Sequential vs parallel processing on a shared time axis.
 * Sequential blocks run one after another in a single lane; parallel blocks start together.
 */
export const ProcessingLanes: React.FC<ProcessingLanesProps> = ({
  x,
  y,
  width = 860,
  mode,
  tasks,
  start = 0,
  laneHeight = 96,
  accent = "blue",
}) => {
  const frame = useCurrentFrame();
  const theme = useTheme();
  const a = useAccent(accent);
  const total =
    mode === "sequential"
      ? tasks.reduce((s, t) => s + t.durationFrames, 0)
      : Math.max(...tasks.map((t) => t.durationFrames));
  const unit = width / Math.max(1, total);
  const lanes = mode === "sequential" ? 1 : tasks.length;
  const gap = 22;
  const height = lanes * laneHeight + (lanes - 1) * gap;
  let offset = 0;
  return (
    <div style={{ position: "absolute", left: x - width / 2, top: y - height / 2, width, height }}>
      {tasks.map((task, i) => {
        const left = mode === "sequential" ? offset * unit : 0;
        const taskStart = start + (mode === "sequential" ? offset : 0);
        offset += task.durationFrames;
        const fill = progress(frame, taskStart, task.durationFrames, easings.linear);
        const top = mode === "sequential" ? 0 : i * (laneHeight + gap);
        const done = fill >= 1;
        return (
          <div
            key={task.label}
            style={{
              position: "absolute",
              left,
              top,
              width: task.durationFrames * unit - (mode === "sequential" ? 8 : 0),
              height: laneHeight,
              borderRadius: 24,
              background: theme.colors.surface,
              border: `4px solid ${done ? theme.colors.success : a.solid}`,
              overflow: "hidden",
            }}
          >
            <div style={{ position: "absolute", left: 0, top: 0, bottom: 0, width: `${fill * 100}%`, background: done ? theme.colors.tealTint : a.tint }} />
            <div style={{ position: "relative", height: "100%", display: "flex", alignItems: "center", justifyContent: "center" }}>
              <Txt size={32} weight={700} mono>
                {task.label}
              </Txt>
            </div>
          </div>
        );
      })}
    </div>
  );
};
