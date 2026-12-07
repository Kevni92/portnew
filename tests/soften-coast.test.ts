import { expect, test } from 'vitest';
import { softenCoast } from '../src/render/soften-coast';
import type { CoastPoint } from '../src/render/clip-ring';
test('rundet Ecken deterministisch und erhält kleine Konturen', () => {
  const ring: CoastPoint[] = [[0,0,false],[100,0,false],[100,100,false],[0,100,false]];
  const rounded = softenCoast(ring, 1);
  expect(rounded).toEqual(softenCoast(ring, 1));
  expect(rounded.length).toBeGreaterThan(ring.length);
  expect(rounded.every(([x,y])=>x>=0&&x<=100&&y>=0&&y<=100)).toBe(true);
  expect(rounded.some(([x,y])=>x===0&&y===0)).toBe(false);
});
test('erhält Clipping- und Kachelgrenzen', () => {
  const ring: CoastPoint[] = [[0,0,true],[100,0,true],[100,100,true],[0,100,true]];
  expect(softenCoast(ring,1)).toEqual(ring);
});
