import React from "react";
import { useTheme } from "../../config/ThemeContext";
import type { AccentName } from "../../types/theme";

/** Resolves an accent name into stroke and tint colours. */
export const useAccent = (accent: AccentName) => {
  const { colors } = useTheme();
  const map = {
    blue: { solid: colors.blue, tint: colors.blueTint },
    teal: { solid: colors.teal, tint: colors.tealTint },
    orange: { solid: colors.orange, tint: colors.orangeTint },
    ink: { solid: colors.ink, tint: colors.inkTint },
    emerald: { solid: colors.emerald, tint: colors.emeraldTint },
    amber: { solid: colors.amber, tint: colors.amberTint },
  } as const;
  return map[accent];
};

export type IllustrationProps = {
  size?: number;
  accent?: AccentName;
  /** Frame-driven 0..1 activity used by blinking LEDs and similar details. */
  active?: boolean;
  frame?: number;
};

const Svg: React.FC<{ size: number; children: React.ReactNode }> = ({ size, children }) => {
  const { colors } = useTheme();
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 120 120"
      fill="none"
      stroke={colors.ink}
      strokeWidth={5}
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      {children}
    </svg>
  );
};

/** LED that blinks on a deterministic frame schedule while `active`. */
const led = (active: boolean | undefined, frame: number, index: number) =>
  active ? ((frame + index * 7) % 24 < 14 ? 1 : 0.25) : 0.35;

export const ServerIllustration: React.FC<IllustrationProps> = ({
  size = 120,
  accent = "blue",
  active,
  frame = 0,
}) => {
  const a = useAccent(accent);
  return (
    <Svg size={size}>
      {[14, 47, 80].map((y, i) => (
        <g key={y}>
          <rect x={14} y={y} width={92} height={26} rx={9} fill={a.tint} />
          <circle cx={31} cy={y + 13} r={4.5} fill={a.solid} stroke="none" opacity={led(active, frame, i)} />
          <path d={`M50 ${y + 13} H88`} />
        </g>
      ))}
    </Svg>
  );
};

export const DatabaseIllustration: React.FC<IllustrationProps> = ({ size = 120, accent = "teal" }) => {
  const a = useAccent(accent);
  return (
    <Svg size={size}>
      <path d="M22 28 V86 C22 95 38 102 60 102 C82 102 98 95 98 86 V28" fill={a.tint} />
      <ellipse cx={60} cy={28} rx={38} ry={14} fill={a.tint} />
      <path d="M22 57 C22 66 38 73 60 73 C82 73 98 66 98 57" />
    </Svg>
  );
};

export const CloudIllustration: React.FC<IllustrationProps> = ({ size = 120, accent = "blue" }) => {
  const a = useAccent(accent);
  return (
    <Svg size={size}>
      <path
        d="M34 88 C18 88 10 76 14 64 C16 54 26 48 36 50 C40 34 58 26 74 34 C84 39 88 46 88 52 C102 52 110 64 106 76 C103 84 96 88 88 88 Z"
        fill={a.tint}
      />
    </Svg>
  );
};

export const CacheIllustration: React.FC<IllustrationProps> = ({ size = 120, accent = "orange" }) => {
  const a = useAccent(accent);
  return (
    <Svg size={size}>
      <rect x={16} y={16} width={88} height={88} rx={22} fill={a.tint} />
      <path d="M68 28 L40 64 H58 L52 94 L80 54 H62 Z" fill={a.solid} stroke={a.solid} />
    </Svg>
  );
};

export const QueueIllustration: React.FC<IllustrationProps> = ({ size = 120, accent = "orange" }) => {
  const a = useAccent(accent);
  return (
    <Svg size={size}>
      <rect x={8} y={36} width={104} height={48} rx={24} fill={a.tint} />
      {[22, 50, 78].map((x) => (
        <rect key={x} x={x} y={47} width={20} height={26} rx={6} fill={a.solid} stroke="none" opacity={0.9} />
      ))}
    </Svg>
  );
};

export const ContainerIllustration: React.FC<IllustrationProps> = ({ size = 120, accent = "blue" }) => {
  const a = useAccent(accent);
  return (
    <Svg size={size}>
      <path d="M60 10 L102 33 V81 L60 104 L18 81 V33 Z" fill={a.tint} />
      <path d="M18 33 L60 56 L102 33 M60 56 V104" />
    </Svg>
  );
};

export const NetworkIllustration: React.FC<IllustrationProps> = ({ size = 120, accent = "teal" }) => {
  const a = useAccent(accent);
  return (
    <Svg size={size}>
      <path d="M60 60 L24 28 M60 60 L98 34 M60 60 L60 106" />
      <circle cx={24} cy={28} r={11} fill={a.tint} />
      <circle cx={98} cy={34} r={11} fill={a.tint} />
      <circle cx={60} cy={106} r={9} fill={a.tint} />
      <circle cx={60} cy={60} r={17} fill={a.solid} stroke={a.solid} />
    </Svg>
  );
};

export const DocumentIllustration: React.FC<IllustrationProps> = ({ size = 120, accent = "blue" }) => {
  const a = useAccent(accent);
  return (
    <Svg size={size}>
      <path d="M30 10 H72 L94 32 V106 H30 Z" fill={a.tint} />
      <path d="M72 10 V32 H94" />
      <path d="M44 56 H80 M44 70 H80 M44 84 H66" />
    </Svg>
  );
};

export const TokenIllustration: React.FC<IllustrationProps> = ({ size = 120, accent = "orange" }) => {
  const a = useAccent(accent);
  return (
    <Svg size={size}>
      <circle cx={38} cy={60} r={22} fill={a.tint} />
      <circle cx={38} cy={60} r={7} fill={a.solid} stroke="none" />
      <path d="M60 60 H108 M92 60 V76 M78 60 V72" />
    </Svg>
  );
};

export const LaptopIllustration: React.FC<IllustrationProps> = ({ size = 120, accent = "blue" }) => {
  const a = useAccent(accent);
  return (
    <Svg size={size}>
      <rect x={20} y={22} width={80} height={56} rx={9} fill={a.tint} />
      <path d="M8 94 H112" />
      <path d="M32 40 H62 M32 54 H80" />
    </Svg>
  );
};

export const MobileIllustration: React.FC<IllustrationProps> = ({ size = 120, accent = "teal" }) => {
  const a = useAccent(accent);
  return (
    <Svg size={size}>
      <rect x={34} y={8} width={52} height={104} rx={13} fill={a.tint} />
      <path d="M52 20 H68" />
      <path d="M46 46 H74 M46 60 H74 M46 74 H64" />
    </Svg>
  );
};

export const ApiIllustration: React.FC<IllustrationProps> = ({ size = 120, accent = "blue" }) => {
  const a = useAccent(accent);
  return (
    <Svg size={size}>
      <path d="M44 34 L22 60 L44 86 M76 34 L98 60 L76 86" />
      <path d="M68 28 L52 92" stroke={a.solid} />
    </Svg>
  );
};

export const CheckIcon: React.FC<{ size?: number; color?: string }> = ({ size = 40, color = "currentColor" }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={3.2} strokeLinecap="round" strokeLinejoin="round">
    <path d="M5 12.5 L10 17.5 L19 7" />
  </svg>
);

export const CrossIcon: React.FC<{ size?: number; color?: string }> = ({ size = 40, color = "currentColor" }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={3.2} strokeLinecap="round">
    <path d="M6 6 L18 18 M18 6 L6 18" />
  </svg>
);
