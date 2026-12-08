// A steady colour per circle for covers with no photo yet.
const COLORS = ['#5F3AA0', '#C24C89', '#E2537A', '#3D6BD6', '#2E8F6A', '#B5651D'];

export function circleGradient(id: number) {
  return COLORS[Math.abs(id) % COLORS.length];
}
