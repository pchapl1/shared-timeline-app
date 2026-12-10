import { brand } from '@/theme/colors';

// A steady colour per circle for covers with no photo yet.
const COLORS = [brand.violet, brand.magenta, brand.pink, brand.blue, brand.teal, brand.ochre];

export function circleGradient(id: number) {
  return COLORS[Math.abs(id) % COLORS.length];
}
