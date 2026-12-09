import React from "react";
import type { PoseName } from "./poses";

/**
 * PLACEHOLDER presenter art: an original flat-vector tech educator (bust, 400×360 viewBox).
 * It is deliberately simple and is NOT final production illustration. Replace it with your own
 * transparent images through `Presenter assets` (see docs/PRESENTER.md); animation code stays the same.
 */

type Eyes = "open" | "wide" | "happy" | "half" | "up" | "side";
type Mouth = "smile" | "grin" | "flat" | "open" | "o" | "wave" | "smirk";
type Arm = { from: [number, number]; via?: [number, number]; to: [number, number]; hand?: "fist" | "point" | "open" };

type Spec = {
  eyes: Eyes;
  mouth: Mouth;
  /** Brow vertical offset in px (negative raises) for left and right. */
  browL: number;
  browR: number;
  /** Brow tilt in degrees (positive tilts the inner end down). */
  tiltL: number;
  tiltR: number;
  /** Head tilt in degrees. */
  tilt: number;
  arms: Arm[];
};

const SHOULDER_L: [number, number] = [96, 280];
const SHOULDER_R: [number, number] = [304, 280];

const SPECS: Record<PoseName, Spec> = {
  neutral: { eyes: "open", mouth: "smile", browL: 0, browR: 0, tiltL: 0, tiltR: 0, tilt: 0, arms: [] },
  thinking: {
    eyes: "up", mouth: "flat", browL: -4, browR: -10, tiltL: 0, tiltR: -6, tilt: -4,
    arms: [{ from: SHOULDER_R, via: [310, 235], to: [238, 212], hand: "fist" }],
  },
  pointLeft: {
    eyes: "side", mouth: "smile", browL: -2, browR: -2, tiltL: 0, tiltR: 0, tilt: -3,
    arms: [{ from: SHOULDER_L, via: [50, 262], to: [6, 226], hand: "point" }],
  },
  pointRight: {
    eyes: "side", mouth: "smile", browL: -2, browR: -2, tiltL: 0, tiltR: 0, tilt: 3,
    arms: [{ from: SHOULDER_R, via: [350, 262], to: [394, 226], hand: "point" }],
  },
  pointUpRight: {
    eyes: "side", mouth: "smile", browL: -2, browR: -4, tiltL: 0, tiltR: 0, tilt: 3,
    arms: [{ from: SHOULDER_R, via: [348, 238], to: [388, 150], hand: "point" }],
  },
  pointUpLeft: {
    eyes: "side", mouth: "smile", browL: -4, browR: -2, tiltL: 0, tiltR: 0, tilt: -3,
    arms: [{ from: SHOULDER_L, via: [52, 238], to: [12, 150], hand: "point" }],
  },
  pointUp: {
    eyes: "up", mouth: "smile", browL: -6, browR: -6, tiltL: 0, tiltR: 0, tilt: 2,
    arms: [{ from: SHOULDER_R, via: [338, 200], to: [350, 70], hand: "point" }],
  },
  explaining: {
    eyes: "open", mouth: "open", browL: -4, browR: -4, tiltL: 0, tiltR: 0, tilt: 2,
    arms: [{ from: SHOULDER_R, via: [352, 292], to: [352, 232], hand: "open" }],
  },
  surprised: {
    eyes: "wide", mouth: "o", browL: -16, browR: -16, tiltL: 0, tiltR: 0, tilt: 0,
    arms: [
      { from: SHOULDER_L, via: [64, 250], to: [92, 208], hand: "open" },
      { from: SHOULDER_R, via: [336, 250], to: [308, 208], hand: "open" },
    ],
  },
  confused: {
    eyes: "side", mouth: "wave", browL: -12, browR: 4, tiltL: -8, tiltR: 8, tilt: -7,
    arms: [{ from: SHOULDER_L, via: [64, 270], to: [60, 232], hand: "open" }],
  },
  happy: {
    eyes: "happy", mouth: "grin", browL: -6, browR: -6, tiltL: 0, tiltR: 0, tilt: 3,
    arms: [{ from: SHOULDER_R, via: [346, 238], to: [330, 190], hand: "fist" }],
  },
  confident: {
    eyes: "half", mouth: "smirk", browL: -2, browR: -6, tiltL: 4, tiltR: -4, tilt: 2,
    arms: [
      { from: SHOULDER_L, via: [120, 318], to: [250, 300], hand: "fist" },
      { from: SHOULDER_R, via: [280, 318], to: [160, 304], hand: "fist" },
    ],
  },
};

const SKIN = "#F0C7A0";
const SKIN_SHADE = "#E0AD84";
const HAIR = "#1E2B2A";
const INK = "#17372E";
const HOODIE = "#07876D";
const HOODIE_DARK = "#056652";

const armPath = (a: Arm): string => {
  const [x1, y1] = a.from;
  const [x2, y2] = a.to;
  const [vx, vy] = a.via ?? [(x1 + x2) / 2, (y1 + y2) / 2];
  return `M ${x1} ${y1} Q ${vx} ${vy} ${x2} ${y2}`;
};

const Hand: React.FC<{ arm: Arm }> = ({ arm }) => {
  const [x, y] = arm.to;
  if (arm.hand === "point") {
    const dx = x - (arm.via?.[0] ?? arm.from[0]);
    const dy = y - (arm.via?.[1] ?? arm.from[1]);
    const len = Math.hypot(dx, dy) || 1;
    const ux = dx / len;
    const uy = dy / len;
    return (
      <g>
        <circle cx={x} cy={y} r={15} fill={SKIN} />
        <path d={`M ${x} ${y} L ${x + ux * 30} ${y + uy * 30}`} stroke={SKIN} strokeWidth={11} strokeLinecap="round" />
      </g>
    );
  }
  if (arm.hand === "open") {
    return (
      <g>
        <circle cx={x} cy={y} r={17} fill={SKIN} />
        {[-22, -8, 6, 20].map((a) => (
          <path
            key={a}
            d={`M ${x} ${y - 8} L ${x + a * 0.9} ${y - 28 + Math.abs(a) * 0.2}`}
            stroke={SKIN}
            strokeWidth={7}
            strokeLinecap="round"
          />
        ))}
      </g>
    );
  }
  return <circle cx={x} cy={y} r={16} fill={SKIN} />;
};

const EyeShape: React.FC<{ cx: number; kind: Eyes; blink: number; side: -1 | 1 }> = ({ cx, kind, blink, side }) => {
  const cy = 152;
  if (kind === "happy") {
    return <path d={`M ${cx - 13} ${cy + 5} Q ${cx} ${cy - 13} ${cx + 13} ${cy + 5}`} stroke={INK} strokeWidth={6} strokeLinecap="round" fill="none" />;
  }
  const rx = kind === "wide" ? 15 : 11.5;
  const ry = kind === "wide" ? 20 : kind === "half" ? 8 : 15;
  const px = kind === "up" ? 2 * side : kind === "side" ? 4 : 0;
  const py = kind === "up" ? -6 : 0;
  return (
    <g style={{ transformOrigin: `${cx}px ${cy}px`, scale: `1 ${blink}` }}>
      <ellipse cx={cx} cy={cy} rx={rx} ry={ry} fill="#FFFFFF" stroke={INK} strokeWidth={3} />
      <ellipse cx={cx + px} cy={cy + py} rx={rx * 0.62} ry={ry * 0.78} fill={INK} />
      <circle cx={cx + px - 3} cy={cy + py - 5} r={3.4} fill="#FFFFFF" />
      {kind === "half" ? <path d={`M ${cx - rx - 2} ${cy - 1} H ${cx + rx + 2}`} stroke={INK} strokeWidth={5} strokeLinecap="round" /> : null}
    </g>
  );
};

const MouthShape: React.FC<{ kind: Mouth }> = ({ kind }) => {
  switch (kind) {
    case "grin":
      return <path d="M 178 188 Q 200 224 222 188 Z" fill="#7A2E2E" stroke={INK} strokeWidth={4} strokeLinejoin="round" />;
    case "open":
      return <ellipse cx={200} cy={199} rx={13} ry={10} fill="#7A2E2E" stroke={INK} strokeWidth={3.5} />;
    case "o":
      return <ellipse cx={200} cy={201} rx={7.5} ry={10} fill="#7A2E2E" stroke={INK} strokeWidth={3.5} />;
    case "flat":
      return <path d="M 187 199 H 213" stroke={INK} strokeWidth={5} strokeLinecap="round" />;
    case "wave":
      return <path d="M 182 199 Q 191 190 200 199 T 218 199" stroke={INK} strokeWidth={5} strokeLinecap="round" fill="none" />;
    case "smirk":
      return <path d="M 184 198 Q 206 204 222 190" stroke={INK} strokeWidth={5} strokeLinecap="round" fill="none" />;
    default:
      return <path d="M 183 193 Q 200 209 217 193" stroke={INK} strokeWidth={5} strokeLinecap="round" fill="none" />;
  }
};

export type CharacterProps = { pose: PoseName; frame: number };

export const Character: React.FC<CharacterProps> = ({ pose, frame }) => {
  const spec = SPECS[pose];
  const blinkPhase = frame % 140;
  const blink = blinkPhase < 4 && spec.eyes !== "happy" ? 0.12 : 1;
  return (
    <svg viewBox="0 0 400 360" width="100%" height="100%" style={{ display: "block", overflow: "visible" }}>
      {/* Hood behind the neck */}
      <path d="M 120 262 Q 200 214 280 262 L 296 300 L 104 300 Z" fill={HOODIE_DARK} />
      {/* Torso */}
      <path d="M 60 360 L 70 296 Q 80 262 126 252 L 274 252 Q 320 262 330 296 L 340 360 Z" fill={HOODIE} />
      <path d="M 176 252 L 200 300 L 224 252 Z" fill={HOODIE_DARK} />
      <path d="M 182 262 L 182 318 M 218 262 L 218 318" stroke="#E8FFF7" strokeWidth={4} strokeLinecap="round" opacity={0.85} />
      {/* Arms */}
      {spec.arms.map((a, i) => (
        <g key={i}>
          <path d={armPath(a)} stroke={HOODIE} strokeWidth={46} strokeLinecap="round" fill="none" />
          <Hand arm={a} />
        </g>
      ))}
      {/* Neck */}
      <path d="M 180 206 H 220 V 258 Q 200 272 180 258 Z" fill={SKIN_SHADE} />
      <g style={{ transformOrigin: "200px 230px", rotate: `${spec.tilt}deg` }}>
        {/* Ears */}
        <ellipse cx={126} cy={160} rx={11} ry={17} fill={SKIN} />
        <ellipse cx={274} cy={160} rx={11} ry={17} fill={SKIN} />
        {/* Head */}
        <path d="M 126 140 Q 126 78 200 76 Q 274 78 274 140 L 270 170 Q 262 216 200 226 Q 138 216 130 170 Z" fill={SKIN} />
        {/* Hair: swept, slightly spiky bangs */}
        <path
          d="M 120 148 Q 108 66 190 50 Q 262 40 284 112 Q 288 138 278 156 Q 270 118 250 108 L 238 128 L 214 100 L 196 126 L 172 104 L 158 130 L 140 112 Q 128 128 130 160 Z"
          fill={HAIR}
        />
        {/* Brows */}
        <path
          d="M 150 130 L 188 130"
          stroke={HAIR}
          strokeWidth={7}
          strokeLinecap="round"
          style={{ transformOrigin: "169px 130px", rotate: `${spec.tiltL}deg`, translate: `0px ${spec.browL}px` }}
        />
        <path
          d="M 212 130 L 250 130"
          stroke={HAIR}
          strokeWidth={7}
          strokeLinecap="round"
          style={{ transformOrigin: "231px 130px", rotate: `${-spec.tiltR}deg`, translate: `0px ${spec.browR}px` }}
        />
        <EyeShape cx={170} kind={spec.eyes} blink={blink} side={-1} />
        <EyeShape cx={230} kind={spec.eyes} blink={blink} side={1} />
        <path d="M 200 168 Q 205 178 198 181" stroke={SKIN_SHADE} strokeWidth={4} strokeLinecap="round" fill="none" />
        <MouthShape kind={spec.mouth} />
        {/* Cheek tint on warm poses */}
        {pose === "happy" || pose === "surprised" ? (
          <>
            <ellipse cx={148} cy={184} rx={14} ry={8} fill="#F4A58F" opacity={0.55} />
            <ellipse cx={252} cy={184} rx={14} ry={8} fill="#F4A58F" opacity={0.55} />
          </>
        ) : null}
      </g>
    </svg>
  );
};
