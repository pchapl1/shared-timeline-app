// src/components/navigation/TabIcons.tsx
// Thin line icons for the bottom bar (set A, picked Dec 8).

import Svg, { Circle, Path, Rect } from 'react-native-svg';

type IconProps = {
  color: string;
  size?: number;
};

const STROKE = 1.6;

function Frame({ size = 22, children }: { size?: number; children: React.ReactNode }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      {children}
    </Svg>
  );
}

const line = (color: string) => ({
  stroke: color,
  strokeWidth: STROKE,
  strokeLinecap: 'round' as const,
  strokeLinejoin: 'round' as const,
});

export function TimelineIcon({ color, size }: IconProps) {
  return (
    <Frame size={size}>
      <Path d="M4 6h16M4 12h10M4 18h13" {...line(color)} />
    </Frame>
  );
}

export function CirclesIcon({ color, size }: IconProps) {
  return (
    <Frame size={size}>
      <Circle cx={9} cy={12} r={6} {...line(color)} />
      <Circle cx={15} cy={12} r={6} {...line(color)} />
    </Frame>
  );
}

export function TripsIcon({ color, size }: IconProps) {
  return (
    <Frame size={size}>
      <Rect x={4} y={8} width={16} height={12} rx={2} {...line(color)} />
      <Path d="M9 8V5h6v3" {...line(color)} />
    </Frame>
  );
}

export function MapIcon({ color, size }: IconProps) {
  return (
    <Frame size={size}>
      <Path d="M9 4L3 6v14l6-2 6 2 6-2V4l-6 2z" {...line(color)} />
      <Path d="M9 4v14M15 6v14" {...line(color)} />
    </Frame>
  );
}

export function MeIcon({ color, size }: IconProps) {
  return (
    <Frame size={size}>
      <Circle cx={12} cy={8} r={4} {...line(color)} />
      <Path d="M4 21c0-4 3.6-7 8-7s8 3 8 7" {...line(color)} />
    </Frame>
  );
}
