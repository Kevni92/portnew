import type { GeoBounds } from './map-view';

const tileDegrees = 10;
const columns = 36;
const rows = 18;
const payloadStart = 4 + (rows * columns + 1) * 4;

export async function loadCoastAtlas(url: string): Promise<DataView> {
  const response = await fetch(url);
  if (!response.ok || !response.body) throw new Error('Küstendaten fehlen');
  const bytes = await new Response(response.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
  const atlas = new DataView(bytes);
  if (atlas.byteLength < payloadStart || atlas.getUint32(0) !== 0x504e4331) {
    throw new Error('Küstenatlas hat ein unbekanntes Format');
  }
  return atlas;
}

export function paintCoast(atlas: DataView, context: CanvasRenderingContext2D, bounds: GeoBounds): void {
  const { west, south, east, north } = bounds;
  const { width, height } = context.canvas;
  const pixelsPerLon = width / (east - west);
  const pixelsPerLat = height / (north - south);
  const land = new Path2D();
  const lakes = new Path2D();

  for (let row = Math.max(0, Math.floor((south + 90) / tileDegrees));
    row < Math.min(rows, Math.ceil((north + 90) / tileDegrees)); row += 1) {
    for (let column = Math.floor((west + 180) / tileDegrees);
      column < Math.ceil((east + 180) / tileDegrees); column += 1) {
      const wrapped = ((column % columns) + columns) % columns;
      const tile = row * columns + wrapped;
      let offset = payloadStart + atlas.getUint32(4 + tile * 4, true);
      const westEdge = column * tileDegrees - 180;
      const southEdge = row * tileDegrees - 90;
      for (const path of [land, lakes]) {
        const partCount = atlas.getUint16(offset, true);
        offset += 2;
        for (let part = 0; part < partCount; part += 1) {
          const ringCount = atlas.getUint16(offset, true);
          offset += 2;
          for (let ring = 0; ring < ringCount; ring += 1) {
            const count = atlas.getUint32(offset, true);
            offset += 4;
            for (let point = 0; point < count; point += 1) {
              const lon = westEdge + atlas.getUint16(offset, true) * tileDegrees / 65535;
              const lat = southEdge + atlas.getUint16(offset + 2, true) * tileDegrees / 65535;
              offset += 4;
              const x = (lon - west) * pixelsPerLon;
              const y = (north - lat) * pixelsPerLat;
              if (point === 0) path.moveTo(x, y);
              else path.lineTo(x, y);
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
