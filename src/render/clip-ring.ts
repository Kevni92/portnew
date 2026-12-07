export type CoastPoint = [number, number, boolean];
/** Clip closed rings before rasterization; inserted vertices stay sharp at the clip edge. */
export function clipRing(input: CoastPoint[], width: number, height: number): CoastPoint[] {
  let points = input;
  for (const [axis, edge, sign] of [[0, -4, 1], [0, width + 4, -1], [1, -4, 1], [1, height + 4, -1]] as const) {
    const output: CoastPoint[] = [];
    if (!points.length) return points;
    let previous = points[points.length - 1]!;
    for (const current of points) {
      const inside = (current[axis] - edge) * sign >= 0;
      if (inside !== ((previous[axis] - edge) * sign >= 0)) {
        const t = (edge - previous[axis]) / (current[axis] - previous[axis]);
        const intersection: CoastPoint = [previous[0] + t * (current[0] - previous[0]), previous[1] + t * (current[1] - previous[1]), true];
        intersection[axis] = edge;
        output.push(intersection);
      }
      if (inside) output.push(current);
      previous = current;
    }
    points = output;
  }
  return points;
}
