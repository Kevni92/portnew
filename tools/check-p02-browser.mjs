import assert from 'node:assert/strict';
import { createReadStream } from 'node:fs';
import { stat } from 'node:fs/promises';
import { createServer } from 'node:http';
import { extname, resolve, sep } from 'node:path';
import { chromium } from 'playwright';

const mime = new Map([
  ['.html', 'text/html'], ['.js', 'text/javascript'], ['.css', 'text/css'],
  ['.json', 'application/json'], ['.webp', 'image/webp'], ['.png', 'image/png'],
]);
const dist = resolve('dist');
const prefix = '/portnew/';
const liveUrl = process.env.PORTNEW_BROWSER_URL;
const server = liveUrl ? null : createServer(async (request, response) => {
  const pathname = new URL(request.url, 'http://127.0.0.1').pathname;
  const file = pathname.startsWith(prefix) ? resolve(dist, decodeURIComponent(pathname.slice(prefix.length)) || 'index.html') : null;
  if (!file?.startsWith(dist + sep) || !(await stat(file).catch(() => undefined))?.isFile()) {
    response.writeHead(404).end();
    return;
  }
  response.writeHead(200, { 'content-type': mime.get(extname(file)) ?? 'application/octet-stream' });
  createReadStream(file).pipe(response);
});
if (server) await new Promise(resolveListening => server.listen(0, '127.0.0.1', resolveListening));
const base = liveUrl ?? `http://127.0.0.1:${server.address().port}${prefix}`;
const executablePath = process.env.PORTNEW_CHROMIUM_PATH;
let browser;
try {
  browser = await chromium.launch({ executablePath, args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  page.setDefaultTimeout(20_000);
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  page.on('response', response => {
    if (response.status() >= 400 && response.url().startsWith(base) && !response.url().endsWith('favicon.ico')) {
      errors.push(`${response.status()} ${response.url()}`);
    }
  });
  const response = await page.goto(base, { waitUntil: 'domcontentloaded' });
  assert.equal(response?.status(), 200);
  const state = id => page.locator('#' + id);
  const text = id => state(id).innerText();
  const button = name => page.getByRole('button', { name, exact: true });
  const selectedMarket = () => state('market-dialog');
  const textile = () => state('market-goods').getByRole('row').filter({ has: button('Tuch') });

  await page.waitForFunction(() => !document.querySelector('#ship-preview').disabled);
  assert.match(await text('game-date'), /1\. Januar 1650.*00:00/);
  assert.equal(await text('player-cash'), '3.000 G');
  assert.match(await text('ship-cargo'), /0,0 \/ 40,0 t/);
  const initialTime = await text('game-date');
  await state('open-market').click();
  await button('Tuch').click();
  assert.match(await textile().innerText(), /18,0 t/);
  await page.waitForTimeout(10_000);
  assert.equal(await text('game-date'), initialTime);
  assert.match(await textile().innerText(), /18,0 t/);
  await page.keyboard.press('Escape');
  assert.equal(await selectedMarket().isVisible(), false);

  await state('port-picker').selectOption('london');
  await state('open-market').click();
  assert.match(await text('market-access'), /Schiff nicht vor Ort/);
  assert.equal(await state('trade-confirm').isDisabled(), true);
  assert.match(await text('ship-location'), /Amsterdam/);
  await button('Schließen').click();
  await state('player-ship').click();
  assert.equal(await state('port-picker').inputValue(), 'amsterdam');

  await state('open-market').click();
  await state('trade-amount').fill('0,15');
  assert.equal(await state('trade-confirm').isDisabled(), true);
  await state('trade-amount').fill('1,0');
  await state('comparison-panel').locator('summary').click();
  await state('comparison-port').selectOption('london');
  assert.match(await text('comparison-result'), /Schätzung bei heutigen Preisen.*Fahrt 12 G.*Netto/);
  await state('trade-confirm').click();
  assert.match(await text('trade-message'), /1,0 t Tuch.*gekauft/);
  assert.match(await textile().innerText(), /17,0 t\s+1,0 t/);
  const cashAfterBuy = await text('player-cash');
  assert.notEqual(cashAfterBuy, '3.000 G');
  await state('goods-filter').selectOption('cargo');
  assert.equal(await state('market-goods').getByRole('row').count(), 1);
  await page.keyboard.press('Escape');

  await state('plan-crossing').click();
  await state('crossing-port').selectOption('london');
  assert.match(await text('crossing-summary'), /4 Tage.*12 G.*5\. Januar 1650/);
  assert.equal(await state('crossing-pause').isVisible(), true);
  await state('confirm-crossing').click();
  assert.match(await text('game-event'), /nach London abgelegt.*12 G bezahlt/);
  assert.match(await text('ship-location'), /Unterwegs nach London.*96 h/);
  const parseMoney = value => Math.round(Number(value.replaceAll('.', '').replace(',', '.').replace(' G', '')) * 100);
  assert.equal(parseMoney(cashAfterBuy) - parseMoney(await text('player-cash')), 1200);
  await state('open-market').click();
  assert.equal(await state('trade-confirm').isDisabled(), true);
  await page.keyboard.press('Escape');
  assert.equal(await text('game-date'), initialTime);

  await button('30x').click();
  await page.waitForFunction(() => document.querySelector('#ship-location').textContent.includes('Im Hafen: London'));
  await button('Pause').click();
  assert.equal(await page.locator('#game-log li').filter({ hasText: 'in London angekommen' }).count(), 1);
  await state('player-ship').click();
  assert.equal(await state('port-picker').inputValue(), 'london');
  await state('open-market').click();
  await state('history-panel').locator(':scope > summary').click();
  await state('history-chart').waitFor({ state: 'visible' });
  await state('history-values').locator('summary').click();
  assert.equal(await state('history-rows').locator('tr').count(), 4);
  await state('trade-side').selectOption('sell');
  await state('trade-amount').fill('1,1');
  assert.equal(await state('trade-confirm').isDisabled(), true);
  await state('trade-max').click();
  assert.equal(await state('trade-amount').inputValue(), '1,0');
  await state('trade-confirm').click();
  assert.match(await text('trade-message'), /1,0 t Tuch.*verkauft/);
  assert.match(await text('ship-cargo'), /0,0 \/ 40,0 t/);
  await state('finance-panel').locator('summary').click();
  await state('game-finances').locator('dt').first().waitFor({ state: 'visible' });
  assert.match(await text('game-finances'), /Realisierter Handelsgewinn.*Reisekosten.*12 G/s);
  await page.keyboard.press('Escape');

  await state('ship-preview').click();
  await state('ship-caption').waitFor({ state: 'visible' });
  assert.match(await text('ship-caption'), /Modellvorschau/);
  await page.waitForFunction(() => performance.getEntriesByName('portnew:terrain-ready').length > 0);
  await state('reset-view').click();
  await state('zoom-in').click();
  await state('zoom-out').click();
  assert.deepEqual(errors, []);

  await page.setViewportSize({ width: 390, height: 844 });
  await page.reload({ waitUntil: 'domcontentloaded' });
  const harbor = state('harbor-panel');
  if (!(await harbor.locator('#open-market').isVisible())) await harbor.locator('summary').click();
  await state('open-market').click();
  assert.equal(await state('market-dialog').isVisible(), true);
  assert.equal(await state('trade-confirm').isEnabled(), true);
  assert.deepEqual(errors, []);
  console.log(`P02 auf ${base}: Start, Pause, Fernmarkt, Kauf, Überfahrt, vier Tagesabschlüsse, Verkauf, Kartensteuerung und mobile Ansicht geprüft.`);
} finally {
  await browser?.close();
  server?.close();
}
