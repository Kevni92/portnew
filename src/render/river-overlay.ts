import type { GeoBounds } from './map-view';

type RiverRow = [name: string, label: string, rank: number, coordinates: number[]];

export interface RiverLine {
  name: string;
  rank: number;
  coordinates: readonly number[];
  bounds: GeoBounds;
}

export async function loadRivers(url: string): Promise<readonly RiverLine[]> {
  const response = await fetch(url);
  if (!response.ok || !response.body) throw new Error('Flussdaten fehlen');
  const unpacked = new Response(response.body.pipeThrough(new DecompressionStream('gzip')));
  const rows = await unpacked.json() as RiverRow[];
  return rows.map(([name, , rank, coordinates]) => {
    const bounds: GeoBounds = { west: 180, east: -180, south: 90, north: -90 };
    for (let i = 0; i < coordinates.length; i += 2) {
      const x = coordinates[i]!;
      const y = coordinates[i + 1]!;
      bounds.west = Math.min(bounds.west, x);
      bounds.east = Math.max(bounds.east, x);
      bounds.south = Math.min(bounds.south, y);
      bounds.north = Math.max(bounds.north, y);
    }
    return { name, rank, coordinates, bounds };
  });
}

const riverWidths = [1200, 900, 520, 360, 260, 145, 110, 75, 65];

export function paintRivers(
  rivers: readonly RiverLine[], context: CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D, bounds: GeoBounds, spanKm: number,
): void {
  if (spanKm > 2100) return;
  const pixelsPerLon = context.canvas.width / (bounds.east - bounds.west);
  const pixelsPerLat = context.canvas.height / (bounds.north - bounds.south);
  const widthMeters = Math.max(0.035, Math.cos((bounds.south + bounds.north) * Math.PI / 360)) * 111195;
  const pixelsPerMeter = Math.sqrt(pixelsPerLon / widthMeters * pixelsPerLat / 111195);
  const maxRank = spanKm > 1000 ? 4 : spanKm > 420 ? 5 : 10;

  context.save();
  context.lineCap = 'round';
  context.lineJoin = 'round';
  // B distinguishes inland flowing water from the open ocean. R remains the land mask.
  context.strokeStyle = '#0000ff';
  for (const river of rivers) {
    if (river.rank > maxRank || river.bounds.north < bounds.south || river.bounds.south > bounds.north) continue;
    const coordinates = river.coordinates;
    for (const shift of [-360, 0, 360]) {
      if (river.bounds.east + shift < bounds.west || river.bounds.west + shift > bounds.east) continue;
      const path = new Path2D();
      const pixelX = (lon: number) => (lon + shift - bounds.west) * pixelsPerLon;
      const pixelY = (lat: number) => (bounds.north - lat) * pixelsPerLat;
      path.moveTo(pixelX(coordinates[0]!), pixelY(coordinates[1]!));
      for (let i = 2; i < coordinates.length - 2; i += 2) {
        const x = pixelX(coordinates[i]!);
        const y = pixelY(coordinates[i + 1]!);
        const nextX = pixelX(coordinates[i + 2]!);
        const nextY = pixelY(coordinates[i + 3]!);
        path.quadraticCurveTo(x, y, (x + nextX) / 2, (y + nextY) / 2);
      }
      path.lineTo(pixelX(coordinates.at(-2)!), pixelY(coordinates.at(-1)!));
      const metres = river.name === 'Rhine' ? 270 : river.name === 'Danube' ? 390 : riverWidths[river.rank - 1] ?? 55;
      context.lineWidth = Math.max(spanKm > 480 ? 0.65 : spanKm > 120 ? 1.0 : 1.5, metres * pixelsPerMeter);
      context.stroke(path);
    }
  }
  context.restore();
}
