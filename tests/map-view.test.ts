import { describe, expect, test } from 'vitest';
import { cameraFrame, detailBounds, minimumSpanKm, panView, zoomSpan } from '../src/render/map-view';

describe('Kartennavigation', () => {
  test('moves over a shorter geographic distance for the same drag when zoomed in', () => {
    const overview = panView({ latitude: 0, longitude: 0, spanKm: 9800 }, 100, 0, 1000);
    const harbor = panView({ latitude: 0, longitude: 0, spanKm: 25 }, 100, 0, 1000);
    expect(harbor.longitude).toBeLessThan(0);
    expect(harbor.longitude / overview.longitude).toBeCloseTo(25 / 9800, 9);
  });

  test('keeps focus continuous across the antimeridian and within polar limits', () => {
    const wrapped = panView({ latitude: 89.4, longitude: 179.99, spanKm: 25 }, -30, 2000, 1000);
    expect(wrapped.latitude).toBe(89.5);
    expect(wrapped.longitude).toBeGreaterThanOrEqual(-180);
    expect(wrapped.longitude).toBeLessThan(-179);
  });

  test('keeps the camera above terrain at ship scale and frames smaller spans', () => {
    const region = cameraFrame(45, 1366, 768);
    const close = cameraFrame(minimumSpanKm, 1366, 768);
    expect(close.altitude).toBeGreaterThan(8800 / 6_371_000);
    expect(close.tilt).toBeGreaterThan(region.tilt);
    expect(close.fov).toBeLessThan(region.fov / 10);
    expect(zoomSpan(minimumSpanKm, 0.1)).toBe(minimumSpanKm);
  });

  test('reuses the regional terrain patch across nearby camera moves', () => {
    const view = { spanKm: 8, latitude: 52.6, longitude: 179.99 };
    const initial = detailBounds(view, 1000, 700);
    expect(initial.east).toBeGreaterThan(180);
    expect(detailBounds({ ...view, longitude: -179.999 }, 1000, 700, initial)).toBe(initial);
    expect(detailBounds({ ...view, spanKm: 1.5 }, 1000, 700, initial)).not.toBe(initial);
  });
});
