import { describe, expect, it } from 'vitest';
import { historicalPorts } from '../src/data/ports';

const requiredRegions = ['Europa', 'Amerika', 'Afrika', 'Asien'];

describe('historical port seed data', () => {
  it('covers the four required regions with at least 45 unique ports', () => {
    expect(historicalPorts.length).toBeGreaterThanOrEqual(45);
    expect(new Set(historicalPorts.map(({ id }) => id)).size).toBe(historicalPorts.length);
    for (const region of requiredRegions) {
      expect(historicalPorts.filter((port) => port.region === region).length).toBeGreaterThan(0);
    }
  });

  it('contains valid coordinates, 1650-era port records, and source links', () => {
    for (const port of historicalPorts) {
      expect(port.id).toMatch(/^[a-z0-9]+(?:-[a-z0-9]+)*$/);
      expect(port.name.trim()).not.toBe('');
      expect(port.latitude).toBeGreaterThanOrEqual(-90);
      expect(port.latitude).toBeLessThanOrEqual(90);
      expect(port.longitude).toBeGreaterThanOrEqual(-180);
      expect(port.longitude).toBeLessThanOrEqual(180);
      expect(port.establishedBy).toBeLessThanOrEqual(1650);
      expect([1, 2, 3]).toContain(port.importance);
      expect(port.sourceUrl).toMatch(/^https:\/\//);
      expect(port.productionPotential.length).toBeGreaterThan(0);
      expect(Object.values(port.startingStock).every((amount) => Number.isFinite(amount) && amount >= 0)).toBe(true);
    }
  });

  it('keeps the Brazil and East African political descriptions specific to 1650', () => {
    const byId = new Map(historicalPorts.map((port) => [port.id, port]));
    expect(byId.get('recife-mauritsstad')?.tradeArea).toContain('Rückeroberung im Januar 1654');
    expect(byId.get('luanda')?.tradeArea).toContain('portugiesische Kontrolle 1650');
    expect(byId.get('mombasa')?.tradeArea).toContain('Swahili-Hafen');
    expect(byId.get('mombasa')?.tradeArea).toContain('Fort Jesus');
  });
});
