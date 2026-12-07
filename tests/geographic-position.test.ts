import { SphereGeometry, Vector3 } from 'three';
import { describe, expect, test } from 'vitest';
import { facesCamera, geographicPosition } from '../src/render/coordinates';

describe('Globuskoordinaten', () => {
  test('align with the texture orientation on the sphere and across the antimeridian', () => {
    const sphere = new SphereGeometry(1, 36, 18);
    const columnCount = 37;
    const cases = [
      { lat: 50, lon: 0, row: 4, column: 18 },
      { lat: -20, lon: 120, row: 11, column: 30 },
      { lat: 0, lon: -180, row: 9, column: 0 },
      { lat: 0, lon: 180, row: 9, column: 36 },
    ];
    for (const { lat, lon, row, column } of cases) {
      const position = new Vector3().fromBufferAttribute(sphere.attributes.position!, row * columnCount + column);
      expect(geographicPosition(lat, lon).distanceTo(position)).toBeLessThan(1e-6);
    }
    sphere.dispose();
  });

  test('hides ports behind the visible horizon, including when zoomed into a region', () => {
    const observer = geographicPosition(0, 0, 1.25);
    expect(facesCamera(geographicPosition(0, 0), observer)).toBe(true);
    expect(facesCamera(geographicPosition(0, 70), observer)).toBe(false);
    expect(facesCamera(geographicPosition(0, 180), observer)).toBe(false);
    expect(facesCamera(geographicPosition(0, 70), geographicPosition(0, 0, 3.2))).toBe(true);
  });
});
