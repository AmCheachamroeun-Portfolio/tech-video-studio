import React from "react";
import type { AccentName } from "../../types/theme";
import type { Point } from "../../lib/animation";
import { Appear } from "../animation/Appear";
import { Connection, DataPacket, PacketKind } from "../diagrams/flow";
import {
  AuthToken,
  BaseNodeProps,
  CacheNode,
  ClientDevice,
  CloudService,
  ContainerNode,
  DatabaseNode,
  FileDocument,
  MessageQueue,
  MobileDevice,
  NetworkNode,
  ServerNode,
} from "../diagrams/nodes";

export type NodeKind =
  | "server"
  | "database"
  | "client"
  | "mobile"
  | "cloud"
  | "cache"
  | "queue"
  | "container"
  | "network"
  | "file"
  | "token";

const NODE_COMPONENTS: Record<NodeKind, React.FC<BaseNodeProps>> = {
  server: ServerNode,
  database: DatabaseNode,
  client: ClientDevice,
  mobile: MobileDevice,
  cloud: CloudService,
  cache: CacheNode,
  queue: MessageQueue,
  container: ContainerNode,
  network: NetworkNode,
  file: FileDocument,
  token: AuthToken,
};

export type ArchNode = Omit<BaseNodeProps, "width" | "height"> & {
  id: string;
  kind: NodeKind;
  /** Frame where the node enters. */
  delay?: number;
  width?: number;
  height?: number;
};

export type ArchEdge = {
  from: string;
  to: string;
  delay: number;
  duration?: number;
  accent?: AccentName;
  arrow?: "end" | "both" | "none";
  /** Optional packet that rides the edge. */
  packet?: { label: string; kind?: PacketKind; delay?: number };
};

export type ArchitectureDiagramProps = {
  nodes: ArchNode[];
  edges: ArchEdge[];
};

const DEFAULT_W = 280;
const DEFAULT_H = 260;

/** Point on the node's rectangle in the direction of `toward`, pulled back by `margin`. */
const edgePoint = (node: ArchNode, toward: Point, margin: number): Point => {
  const hw = (node.width ?? DEFAULT_W) / 2 + margin;
  const hh = (node.height ?? DEFAULT_H) / 2 + margin;
  const dx = toward.x - node.x;
  const dy = toward.y - node.y;
  const scale = Math.min(dx === 0 ? Infinity : hw / Math.abs(dx), dy === 0 ? Infinity : hh / Math.abs(dy));
  return { x: node.x + dx * scale, y: node.y + dy * scale };
};

/** Generic box-and-arrow diagram built from node kinds and edges. */
export const ArchitectureDiagram: React.FC<ArchitectureDiagramProps> = ({ nodes, edges }) => {
  const byId = new Map(nodes.map((n) => [n.id, n]));
  return (
    <>
      {edges.map((edge) => {
        const a = byId.get(edge.from);
        const b = byId.get(edge.to);
        if (!a || !b) {
          return null;
        }
        const points = [edgePoint(a, b, 14), edgePoint(b, a, 18)];
        const duration = edge.duration ?? 24;
        return (
          <React.Fragment key={`${edge.from}-${edge.to}`}>
            <Connection points={points} start={edge.delay} duration={duration} accent={edge.accent ?? "blue"} arrow={edge.arrow ?? "end"} />
            {edge.packet ? (
              <DataPacket
                points={points}
                start={edge.packet.delay ?? edge.delay + duration}
                duration={duration}
                kind={edge.packet.kind ?? "data"}
                label={edge.packet.label}
              />
            ) : null}
          </React.Fragment>
        );
      })}
      {nodes.map((node) => {
        const Component = NODE_COMPONENTS[node.kind];
        const { id, kind, delay, ...rest } = node;
        void id;
        void kind;
        return (
          <Appear key={node.id} delay={delay ?? 0} from="none" scaleFrom={0.9} style={{ position: "absolute", inset: 0, transformOrigin: `${node.x}px ${node.y}px` }}>
            <Component {...rest} />
          </Appear>
        );
      })}
    </>
  );
};
