import type { CoastPoint } from './clip-ring';

/** Three bounded Chaikin passes: round survey corners without erasing small inlets. */
export function softenCoast(input: CoastPoint[], pixelsPerMeter: number): CoastPoint[] {
  // Arc-length Gaussian low-pass removes the staircase present in source contours.
  const radius = 400 * pixelsPerMeter;
  const sigma = 150 * pixelsPerMeter;
  let points: CoastPoint[] = input.map((point, index) => {
    if (point[2] || sigma <= 0) return point;
    let x = point[0], y = point[1], weight = 1;
    for (const direction of [-1, 1]) {
      let distance = 0;
      let previous = point;
      for (let step = 1; step <= Math.min(64, input.length - 1); step++) {
        const candidate = input[(index + direction * step + input.length) % input.length]!;
        distance += Math.hypot(candidate[0] - previous[0], candidate[1] - previous[1]);
        if (candidate[2] || distance > radius) break;
        const w = Math.exp(-distance * distance / (2 * sigma * sigma));
        x += candidate[0] * w; y += candidate[1] * w; weight += w;
        previous = candidate;
      }
    }
    const dx = x / weight - point[0], dy = y / weight - point[1];
    const blend = Math.min(1, 80 * pixelsPerMeter / Math.max(0.001, Math.hypot(dx, dy)));
    return [point[0] + dx * blend, point[1] + dy * blend, false];
  });
  const maxCut = 60 * pixelsPerMeter;
  for (let pass = 0; pass < 3; pass++) {
    const result: CoastPoint[] = [];
    for (let i = 0; i < points.length; i++) {
      const a = points[i]!;
      const b = points[(i + 1) % points.length]!;
      if (a[2] || b[2]) { result.push(a); continue; }
      const length = Math.hypot(b[0] - a[0], b[1] - a[1]);
      if (length < 0.1) { result.push(a); continue; }
      const t = Math.min(0.25, maxCut / length);
      result.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, false],
        [b[0] - (b[0] - a[0]) * t, b[1] - (b[1] - a[1]) * t, false]);
    }
    points = result;
  }
  return points;
}
