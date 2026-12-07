import { expect, test } from 'vitest';
import { clipRing } from '../src/render/clip-ring';
test('erhält Landflächen, die den kompletten Ausschnitt umschließen', () => {
  const ring = clipRing([[-100,-100,false],[200,-100,false],[200,200,false],[-100,200,false]],100,100);
  expect(ring).toHaveLength(4);
  expect(ring.every(([x,y])=>x>=-4&&x<=104&&y>=-4&&y<=104)).toBe(true);
});
test('verwirft außerhalb liegende Küsten ohne künstliche Verbindung', () => {
  expect(clipRing([[200,200,false],[300,200,false],[300,300,false]],100,100)).toEqual([]);
});
