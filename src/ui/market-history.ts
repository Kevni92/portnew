import { hoursPerDay } from '../data/economy';
import type { DailyMarket } from '../sim/model';
import { cash, cells, gameElement, stamp, tons } from './game-format';

export function renderHistory(history: readonly DailyMarket[], period: number): void {
  const summary = gameElement('history-summary');
  const chart = gameElement<HTMLCanvasElement>('history-chart');
  const values = gameElement('history-values');
  const body = gameElement<HTMLTableSectionElement>('history-rows');
  const data = history.slice(-period);
  const recent = data.at(-1);
  chart.hidden = !recent;
  values.hidden = !recent;
  if (!recent) {
    summary.textContent = 'Noch keine abgeschlossenen Spieltage.';
    body.replaceChildren();
    return;
  }
  summary.textContent = `Letzter Abschluss · Bestand ${tons(recent.stockLots)} · Kauf / 100 kg ${recent.buyCents === null ? 'ausverkauft' : cash(recent.buyCents)} · Fehlmenge ${tons(recent.shortageLots)}. Linien: Bestand (blau) und Kaufpreis (gold), jeweils eigene Skala.`;
  body.replaceChildren();
  for (const entry of data) {
    cells(body.insertRow(), [stamp(entry.day * hoursPerDay), tons(entry.stockLots),
      entry.buyCents === null ? 'Ausverkauft' : cash(entry.buyCents),
      entry.sellCents === null ? 'Nicht verfügbar' : cash(entry.sellCents), tons(entry.shortageLots)]);
  }
  const context = chart.getContext('2d');
  if (!context) return;
  const { width, height } = chart;
  context.clearRect(0, 0, width, height);
  plot(data.map(row => row.stockLots), '#8cd6d8');
  plot(data.map(row => row.buyCents), '#efd39c');

  function plot(series: (number | null)[], color: string): void {
    if (!context) return;
    const max = Math.max(1, ...series.map(value => value ?? 0));
    context.strokeStyle = context.fillStyle = color;
    context.lineWidth = 2;
    context.beginPath();
    let connected = false;
    series.forEach((value, index) => {
      if (value === null) {
        connected = false;
        return;
      }
      const x = 7 + index * (width - 14) / Math.max(1, data.length - 1);
      const y = height - 7 - value * (height - 14) / max;
      if (connected) context.lineTo(x, y);
      else context.moveTo(x, y);
      context.fillRect(x - 2, y - 2, 4, 4);
      connected = true;
    });
    context.stroke();
  }
}
