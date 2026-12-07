import { softenCoast } from './soften-coast';
import { clipRing } from './clip-ring';
import type { GeoBounds } from './map-view';

const tileDegrees = 10;
const columns = 36;
const rows = 18;
const payloadStart = 4 + (rows * columns + 1) * 4;

export interface CoastAtlas {
  bytes: DataView;
  wide: boolean;
}

export interface CoastLayers {
  base?: CoastAtlas;
  high: ReadonlyMap<number, CoastAtlas>;
  full: ReadonlyMap<FullCoastArea, CoastAtlas>;
}

type FullCoastArea = 'hudson' | 'europe';

function wrappedColumn(column: number): number {
  return ((column % columns) + columns) % columns;
}

function columnsIn(bounds: GeoBounds): [number, number] {
  return [Math.floor((bounds.west + 180) / tileDegrees), Math.ceil((bounds.east + 180) / tileDegrees)];
}

function rowsIn(bounds: GeoBounds): [number, number] {
  return [Math.max(0, Math.floor((bounds.south + 90) / tileDegrees)), Math.min(rows, Math.ceil((bounds.north + 90) / tileDegrees))];
}

function fullArea(row: number, column: number): FullCoastArea | undefined {
  if ((row === 12 && column === 10) || (row === 13 && (column === 10 || column === 11))) return 'hudson';
  if ((row === 12 && column >= 16 && column <= 17)
    || (row === 13 && column >= 16 && column <= 18)
    || (row === 14 && column >= 17 && column <= 19)) return 'europe';
  return undefined;
}

export function detailFiles(bounds: GeoBounds, spanKm: number) {
  const [firstColumn, lastColumn] = columnsIn(bounds);
  const [firstRow, lastRow] = rowsIn(bounds);
  const high = new Set<number>();
  const full = new Set<FullCoastArea>();
  if (spanKm > 650 || lastRow <= 3) return { high, full };

  for (let column = firstColumn; column < lastColumn; column += 1) {
    const wrapped = wrappedColumn(column);
    high.add(Math.floor(wrapped / 6));
    if (spanKm <= 140) {
      for (let row = firstRow; row < lastRow; row += 1) {
        const area = fullArea(row, wrapped);
        if (area) full.add(area);
      }
    }
  }
  return { high, full };
}

export async function loadCoastAtlas(url: string): Promise<CoastAtlas> {
  const response = await fetch(url);
  if (!response.ok || !response.body) throw new Error('Küstendaten fehlen');
  const bytes = new DataView(await new Response(response.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer());
  const magic = bytes.byteLength >= payloadStart ? bytes.getUint32(0) : 0;
  if (magic !== 0x504e4331 && magic !== 0x504e4431) throw new Error('Küstenatlas hat ein unbekanntes Format');
  return { bytes, wide: magic === 0x504e4431 };
}

function hasTile(atlas: CoastAtlas | undefined, tile: number): atlas is CoastAtlas {
  return !!atlas && atlas.bytes.getUint32(4 + tile * 4, true) < atlas.bytes.getUint32(8 + tile * 4, true);
}

function tileAtlas(layers: CoastLayers, row: number, column: number, spanKm: number): CoastAtlas | undefined {
  const tile = row * columns + column;
  const area = spanKm <= 140 ? fullArea(row, column) : undefined;
  const full = area ? layers.full.get(area) : undefined;
  if (hasTile(full, tile)) return full;
  const high = spanKm <= 650 ? layers.high.get(Math.floor(column / 6)) : undefined;
  if (hasTile(high, tile)) return high;
  if (hasTile(layers.base, tile)) return layers.base;
  return undefined;
}

function read24(bytes: DataView, offset: number): number {
  return bytes.getUint16(offset, true) + bytes.getUint8(offset + 2) * 65536;
}

export function paintCoast(layers: CoastLayers, context: CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D, bounds: GeoBounds, spanKm: number): void {
  const { west, south, east, north } = bounds;
  const { width, height } = context.canvas;
  const pixelsPerLon = width / (east - west);
  const pixelsPerLat = height / (north - south);
  const land = new Path2D();
  const lakes = new Path2D();
  const [firstColumn, lastColumn] = columnsIn(bounds);
  const [firstRow, lastRow] = rowsIn(bounds);

  for (let row = firstRow; row < lastRow; row += 1) {
    for (let column = firstColumn; column < lastColumn; column += 1) {
      const wrapped = wrappedColumn(column);
      const atlas = tileAtlas(layers, row, wrapped, spanKm);
      if (!atlas) continue;
      const { bytes, wide } = atlas;
      const tile = row * columns + wrapped;
      let offset = payloadStart + bytes.getUint32(4 + tile * 4, true);
      const westEdge = column * tileDegrees - 180;
      const southEdge = row * tileDegrees - 90;
      const unit = tileDegrees / (wide ? 0xFFFFFF : 0xFFFF);
      const stride = wide ? 3 : 2;
      for (const path of [land, lakes]) {
        const partCount = bytes.getUint16(offset, true);
        offset += 2;
        for (let part = 0; part < partCount; part += 1) {
          const ringCount = bytes.getUint16(offset, true);
          offset += 2;
          for (let ring = 0; ring < ringCount; ring += 1) {
            const count = bytes.getUint32(offset, true);
            offset += 4;
            let points: [number, number, boolean][] = [];
            for (let point = 0; point < count; point += 1) {
              const lon = westEdge + (wide ? read24(bytes, offset) : bytes.getUint16(offset, true)) * unit;
              const lat = southEdge + (wide ? read24(bytes, offset + stride) : bytes.getUint16(offset + stride, true)) * unit;
              offset += stride * 2;
              const x = (lon - west) * pixelsPerLon;
              const y = (north - lat) * pixelsPerLat;
              // Keep tile clipping edges fixed so neighbouring tiles remain watertight.
              const boundary = lon <= westEdge + unit || lon >= westEdge + tileDegrees - unit
                || lat <= southEdge + unit || lat >= southEdge + tileDegrees - unit;
              points.push([x, y, boundary]);
            }
            points = clipRing(points, width, height);
            if (points.length === 0) continue;
            if (spanKm <= 650 && path === land) {
              const cosLat = Math.max(0.035, Math.cos((south + north) * Math.PI / 360));
              points = softenCoast(points, Math.sqrt(pixelsPerLon / (111195 * cosLat) * pixelsPerLat / 111195));
            }
            path.moveTo(points[0]![0], points[0]![1]);
            for (let point = 1; point < points.length; point += 1) {
              const current = points[point]!;
              const next = points[(point + 1) % points.length]!;
              if (spanKm <= 650 && !current[2] && !next[2]) {
                path.quadraticCurveTo(current[0], current[1], (current[0] + next[0]) / 2, (current[1] + next[1]) / 2);
              } else {
                path.lineTo(current[0], current[1]);
              }
            }
            path.closePath();
          }
        }
      }
    }
  }

  context.fillStyle = '#000000';
  context.fillRect(0, 0, width, height);
  context.fillStyle = '#ffffff';
  context.fill(land);
  context.fillStyle = '#000000';
  context.fill(lakes);
}
