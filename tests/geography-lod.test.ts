import { describe, expect, test } from 'vitest';
import { historicalPorts } from '../src/data/ports';
import { inlandCorridors, inlandLeg } from '../src/data/inland-waterways';
import { detailFiles } from '../src/render/coast-detail';

describe('Geografie im Zoom', () => {
  test('lädt zusätzliche Küstendaten nur für den passenden Ausschnitt', () => {
    const hudson = { west: -74.11, east: -73.89, south: 40.55, north: 40.82 };
    expect(detailFiles(hudson, 1000).high.size).toBe(0);
    expect([...detailFiles(hudson, 300).high]).toEqual([1]);
    expect(detailFiles(hudson, 300).full.size).toBe(0);
    expect([...detailFiles(hudson, 24).full]).toEqual(['hudson']);
    expect([...detailFiles({ west: 4, east: 5, south: 52, north: 53 }, 24).full]).toEqual(['europe']);
  });

  test('kachelt die Datumsgrenze ohne Fernanfragen', () => {
    const files = detailFiles({ west: 179, east: 181, south: -20, north: -18 }, 100);
    expect([...files.high]).toEqual([5, 0]);
    expect(files.full.size).toBe(0);
  });
});

describe('Binnenhäfen', () => {
  test('ordnet jedem Flussabschnitt vorhandene Häfen und einen flachgehenden Bootstyp zu', () => {
    const ids = new Set(historicalPorts.map((port) => port.id));
    for (const corridor of inlandCorridors) {
      expect(corridor.portIds.every((id) => ids.has(id))).toBe(true);
      expect(corridor.vesselType).toBe('shallow-riverboat');
      expect(corridor.maxDraftMeters).toBeLessThan(1.3);
    }
    expect(inlandLeg('mainz', 'koblenz')?.requiresTowing).toBe(false);
    expect(inlandLeg('koblenz', 'mainz')?.requiresTowing).toBe(true);
    expect(inlandLeg('vienna', 'linz')?.requiresTowing).toBe(true);
    expect(inlandLeg('mainz', 'dordrecht')).toBeUndefined();
    expect(inlandLeg('mainz', 'regensburg')).toBeUndefined();
  });
});
