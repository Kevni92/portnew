import { expect, test } from 'vitest';
import { encodeShoreDistance } from '../src/render/shore-distance';

test('encodes signed distance from the combined mask without changing land coverage', () => {
  const values = [0, 0, 0, 255, 255, 255];
  const pixels = Uint8ClampedArray.from([...values, ...values].flatMap((value) => [value, value, value, 255]));
  encodeShoreDistance(pixels, 6, 2, 8, 24);
  expect([...pixels.filter((_, index) => index % 4 === 0)]).toEqual([...values, ...values]);
  expect([...pixels.filter((_, index) => index % 4 === 1)]).toEqual([92, 100, 112, 144, 156, 164, 92, 100, 112, 144, 156, 164]);
});

test('sets a constant offshore or inland distance where a mask has no coastline', () => {
  for (const [value, encoded] of [[0, 1], [255, 255]]) {
    const pixels = Uint8ClampedArray.from(Array.from({ length: 4 }, () => [value, value, value, 255]).flat());
    encodeShoreDistance(pixels, 2, 2, 8, 8);
    expect([...pixels.filter((_, index) => index % 4 === 1)]).toEqual(Array(4).fill(encoded));
  }
});
