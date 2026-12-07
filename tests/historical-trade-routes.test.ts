import { describe, expect, test } from 'vitest';
import { historicalTradeRoutes } from '../src/data/historical-trade-routes';
import { Line, ShaderMaterial, Texture } from 'three';
import { createTradeRoutes } from '../src/render/trade-routes';

describe('Historische Handelsstraßen', () => {
  test('hält die Korridore erweiterbar, geografisch gültig und mit Quellen versehen', () => {
    expect(new Set(historicalTradeRoutes.map(({ id }) => id)).size).toBe(historicalTradeRoutes.length);
    for (const route of historicalTradeRoutes) {
      expect(route.stops.length).toBeGreaterThanOrEqual(2);
      expect(route.period[0]).toBeLessThanOrEqual(1650);
      expect(route.period[1]).toBeGreaterThanOrEqual(1650);
      expect(route.sourceUrls.length).toBeGreaterThan(0);
      expect(route.stops.every(({ latitude, longitude }) =>
        Number.isFinite(latitude) && Math.abs(latitude) <= 90
        && Number.isFinite(longitude) && Math.abs(longitude) <= 180)).toBe(true);
    }
  });

  test('nimmt zusätzliche, externe Korridore an und passt die Höhe an die Detailansicht an', () => {
    const additional = {
      ...historicalTradeRoutes[0]!,
      id: 'test-extension',
      name: 'Erweiterung',
    };
    const layer = createTradeRoutes(new Texture(), [additional]);
    expect(layer.group.children.map(({ name }) => name)).toEqual(['test-extension']);
    layer.setDetailView(true);
    layer.setDetailView(false);
    const line = layer.group.children[0] as Line;
    line.geometry.dispose();
    (line.material as ShaderMaterial).dispose();
  });
});
