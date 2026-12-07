import { afterEach, describe, expect, test, vi } from 'vitest';

vi.mock('../src/render/coast-detail', () => ({
  detailFiles: () => ({ high: new Set(), full: new Set() }),
  loadCoastAtlas: vi.fn(async () => ({ bytes: new DataView(new ArrayBuffer(4)), wide: false })),
  paintCoast: vi.fn(),
}));
vi.mock('../src/render/river-overlay', () => ({ loadRivers: vi.fn(async () => []), paintRivers: vi.fn() }));

afterEach(() => { vi.unstubAllGlobals(); vi.resetModules(); });

describe('Küstenmaske im Worker', () => {
  test('sendet das Bild mit der richtigen Kennung und Bildausrichtung zurück', async () => {
    const postMessage = vi.fn();
    const scope = { onmessage: undefined as ((event: unknown) => void) | undefined, postMessage };
    const bitmap = { width: 2048, height: 2048 };
    vi.stubGlobal('self', scope);
    vi.stubGlobal('OffscreenCanvas', class { getContext() { return {}; } });
    const createBitmap = vi.fn(async () => bitmap);
    vi.stubGlobal('createImageBitmap', createBitmap);
    await import('../src/render/terrain-mask-worker');
    scope.onmessage!({ data: { id: 8, spanKm: 1500, assets: '/geography/', bounds: { west: 0, east: 20, south: 40, north: 55 } } });
    await vi.waitFor(() => expect(postMessage).toHaveBeenCalled());
    expect(postMessage).toHaveBeenCalledWith({ id: 8, bitmap, distanceReady: false, texelMeters: expect.any(Number) }, [bitmap]);
    expect(createBitmap).toHaveBeenCalledWith(expect.anything(), { imageOrientation: 'flipY' });
  });
});
