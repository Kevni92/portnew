import { detailFiles, loadCoastAtlas, paintCoast } from './coast-detail';
import type { CoastAtlas, CoastLayers } from './coast-detail';
import { loadRivers, paintRivers } from './river-overlay';
import type { RiverLine } from './river-overlay';
import { encodeShoreDistance } from './shore-distance';
import type { GeoBounds } from './map-view';

export interface MaskRequest { id: number; bounds: GeoBounds; spanKm: number; assets: string }
export type MaskResponse = { id: number; bitmap: ImageBitmap; distanceReady: boolean; texelMeters: number } | { id: number; error: string };
const scope = self as unknown as { onmessage: ((event: MessageEvent<MaskRequest>) => void) | null; postMessage: (message: MaskResponse, transfer?: Transferable[]) => void };
const resolution = 2048;
const canvas = new OffscreenCanvas(resolution, resolution);
const context = canvas.getContext('2d', { alpha: false, willReadFrequently: true });
const high = new Map<number, CoastAtlas>();
const full = new Map<'hudson' | 'europe', CoastAtlas>();
const layers: CoastLayers = { high, full };
const atlasCache = new Map<string, Promise<CoastAtlas>>();
let rivers: Promise<readonly RiverLine[]> | undefined;
let workspace: Float32Array | undefined;

function atlas(assets: string, name: string): Promise<CoastAtlas> {
  let result = atlasCache.get(name);
  if (!result) {
    result = loadCoastAtlas(`${assets}${name}.pnc`);
    atlasCache.set(name, result);
  }
  return result;
}

async function render(request: MaskRequest): Promise<void> {
  try {
    if (!context) throw new Error('Küstenmaske nicht verfügbar');
    const { bounds, spanKm, assets } = request;
    const files = detailFiles(bounds, spanKm);
    // Warm the next detail levels while the current coarse view remains usable.
    if (spanKm <= 1500) {
      const upcoming = detailFiles(bounds, 140);
      for (const id of upcoming.high) void atlas(assets, `shore-${id}`).catch(() => {});
      for (const id of upcoming.full) void atlas(assets, `shore-full-${id}`).catch(() => {});
    }
    if (spanKm <= 2100) rivers ??= loadRivers(`${assets}rivers.pnr`);
    const [base, riverLines] = await Promise.all([
      layers.base ? Promise.resolve(layers.base) : atlas(assets, 'world-coast'),
      rivers && spanKm <= 2100 ? rivers : Promise.resolve([]),
      ...[...files.high].map(async (id) => {
        if (!high.has(id)) { try { high.set(id, await atlas(assets, `shore-${id}`)); } catch { /* use base coastline */ } }
      }),
      ...[...files.full].map(async (id) => {
        if (!full.has(id)) { try { full.set(id, await atlas(assets, `shore-full-${id}`)); } catch { /* use available coastline */ } }
      }),
    ]);
    layers.base = base;
    paintCoast(layers, context, bounds, spanKm);
    paintRivers(riverLines, context, bounds, spanKm);
    const cosLat = Math.max(0.01, Math.cos((bounds.north + bounds.south) * Math.PI / 360));
    const dx = (bounds.east - bounds.west) * 111195 * cosLat / resolution;
    const dy = (bounds.north - bounds.south) * 111195 / resolution;
    const distanceReady = Math.max(dx, dy) < 160;
    if (distanceReady) {
      const image = context.getImageData(0, 0, resolution, resolution);
      workspace ??= new Float32Array(resolution * resolution);
      encodeShoreDistance(image.data, resolution, resolution, dx, dy, workspace);
      context.putImageData(image, 0, 0);
    }
    const bitmap = await createImageBitmap(canvas, { imageOrientation: 'flipY' });
    scope.postMessage({ id: request.id, bitmap, distanceReady, texelMeters: Math.max(dx, dy) }, [bitmap]);
  } catch (error) {
    scope.postMessage({ id: request.id, error: error instanceof Error ? error.message : 'Kartenaufbau fehlgeschlagen' });
  }
}
scope.onmessage = (event) => { void render(event.data); };
