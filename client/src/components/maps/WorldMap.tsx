import { useMemo, useState } from 'react';
import { Pressable, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';

import { AppText } from '@/components/ui/AppText';
import { mapExtrasStyles as styles } from '@/styles/maps/mapExtrasStyles';
import { colors } from '@/theme/colors';
import { WORLD_HEIGHT, WORLD_PATHS, WORLD_WIDTH } from '@/utils/maps/worldPaths';

type Box = [number, number, number, number];
const boxes = new Map<string, Box>();

function boxOf(code: string): Box | null {
  if (boxes.has(code)) return boxes.get(code)!;
  const d = WORLD_PATHS[code];
  if (!d) return null;
  // Use the main landmass, so France isn't stretched to French Guiana.
  let best: Box | null = null;
  for (const part of d.split('M').filter(Boolean)) {
    const n = part.match(/-?\d+(\.\d+)?/g)!.map(Number);
    let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
    for (let i = 0; i + 1 < n.length; i += 2) {
      x0 = Math.min(x0, n[i]); x1 = Math.max(x1, n[i]);
      y0 = Math.min(y0, n[i + 1]); y1 = Math.max(y1, n[i + 1]);
    }
    if (!best || (x1 - x0) * (y1 - y0) > (best[2] - best[0]) * (best[3] - best[1])) best = [x0, y0, x1, y1];
  }
  boxes.set(code, best!);
  return best;
}

/** The area around the visited countries, or the whole world. */
function viewFor(visited: Set<string>): Box | null {
  let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
  visited.forEach((c) => {
    const b = boxOf(c);
    if (!b || b[2] - b[0] > WORLD_WIDTH * 0.4) return;
    x0 = Math.min(x0, b[0]); y0 = Math.min(y0, b[1]); x1 = Math.max(x1, b[2]); y1 = Math.max(y1, b[3]);
  });
  if (!isFinite(x0)) return null;
  const aspect = WORLD_WIDTH / WORLD_HEIGHT;
  let w = Math.max((x1 - x0) * 1.3, WORLD_WIDTH * 0.18);
  let h = Math.max((y1 - y0) * 1.3, w / aspect);
  w = Math.max(w, h * aspect);
  if (w > WORLD_WIDTH * 0.6) return null; // spread out: the whole world reads better
  const cx = (x0 + x1) / 2;
  const cy = (y0 + y1) / 2;
  const vx = Math.min(Math.max(cx - w / 2, 0), WORLD_WIDTH - w);
  const vy = Math.min(Math.max(cy - h / 2, 0), WORLD_HEIGHT - h);
  return [vx, vy, w, h];
}

/** A flat world map with the countries you've been to lit up. */
export function WorldMap({ visited, width }: { visited: Set<string>; width: number }) {
  const [whole, setWhole] = useState(false);
  const key = [...visited].sort().join(',');
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const zoom = useMemo(() => viewFor(visited), [key]);
  const view = whole || !zoom ? [0, 0, WORLD_WIDTH, WORLD_HEIGHT] : zoom;
  const height = (width * view[3]) / view[2];

  return (
    <View style={{ width, height }}>
      <Svg width={width} height={height} viewBox={view.join(' ')}>
        {Object.entries(WORLD_PATHS).map(([code, d]) => {
          const on = visited.has(code);
          return (
            <Path
              key={code}
              d={d}
              fill={on ? colors.primary : colors.surfaceMuted}
              fillOpacity={on ? 0.9 : 1}
              stroke={colors.background}
              strokeWidth={(0.6 * view[2]) / WORLD_WIDTH}
            />
          );
        })}
      </Svg>
      {zoom ? (
        <Pressable
          accessibilityRole="button"
          onPress={() => setWhole((w) => !w)}
          style={[styles.chip, { position: 'absolute', right: 14, bottom: 10 }]}
        >
          <AppText style={styles.chipText}>{whole ? 'Zoom in' : 'Whole world'}</AppText>
        </Pressable>
      ) : null}
    </View>
  );
}
