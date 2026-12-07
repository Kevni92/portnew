import { describe, expect, test } from 'vitest';
import { LatestJob } from '../src/render/latest-job';

describe('Hintergrundaufträge für die Karte', () => {
  test('führt höchstens einen Auftrag aus und ersetzt überholte Zoomstände', () => {
    const started: number[] = [];
    const queue = new LatestJob<number>((value) => started.push(value));
    queue.request(1);
    queue.request(2);
    queue.request(3);
    expect(started).toEqual([1]);
    queue.complete();
    expect(started).toEqual([1, 3]);
    queue.complete();
    queue.request(4);
    expect(started).toEqual([1, 3, 4]);
  });
});
