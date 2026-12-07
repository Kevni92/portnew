import { build } from 'vite';
import { expect, test } from 'vitest';

test('the production shell loads bundled scripts and styles from its Pages subdirectory', async () => {
  const result = await build({ logLevel: 'silent', build: { write: false } });
  if (!('output' in result)) throw new Error('Expected one production bundle');

  const files = result.output;
  const html = files.find((file) => file.type === 'asset' && file.fileName === 'index.html');
  if (html?.type !== 'asset' || typeof html.source !== 'string') {
    throw new Error('The production bundle is missing index.html');
  }

  const assets = [...html.source.matchAll(/(?:src|href)="([^"]+\.(?:js|css))"/g)]
    .map((match) => match[1] ?? '');
  expect(assets).toEqual(expect.arrayContaining([
    expect.stringMatching(/^\.\/assets\/.+\.js$/),
    expect.stringMatching(/^\.\/assets\/.+\.css$/),
  ]));
  for (const asset of assets) {
    expect(asset).toMatch(/^\.\/assets\//);
    expect(files.some((file) => file.fileName === asset.slice(2))).toBe(true);
  }
}, 15_000);
