import { kgPerLot } from '../data/economy';
import { calendarDate } from '../runtime/clock';

const number = new Intl.NumberFormat('de-DE', { maximumFractionDigits: 2 });
const tonnes = new Intl.NumberFormat('de-DE', { minimumFractionDigits: 1, maximumFractionDigits: 1 });
const dateTime = new Intl.DateTimeFormat('de-DE', {
  timeZone: 'UTC', day: 'numeric', month: 'long', year: 'numeric', hour: '2-digit', minute: '2-digit',
});

export const cash = (cents: number): string => `${number.format(cents / 100)} G`;
export const tons = (lots: number): string => `${tonnes.format(lots * kgPerLot / 1000)} t`;
export const days = (value: number): string => `${number.format(value)} Tage`;
export const stamp = (hour: number): string => dateTime.format(calendarDate(hour));

export function readLots(input: string): number | null {
  const match = input.trim().match(/^(\d+)(?:[,.](\d)0*)?$/);
  if (!match) return null;
  const lots = Number(match[1]) * 10 + Number(match[2] ?? 0);
  return Number.isSafeInteger(lots) && lots > 0 ? lots : null;
}

export function gameElement<T extends HTMLElement = HTMLElement>(id: string): T {
  const result = document.getElementById(id);
  if (!result) throw new Error(`Missing game element: ${id}`);
  return result as T;
}

export function cells(row: HTMLTableRowElement, values: readonly string[]): void {
  for (const value of values) row.insertCell().textContent = value;
}
