import { hoursPerDay, millisecondsPerDayAt1x, startDate } from '../data/economy';
import type { Speed } from '../data/economy';

const millisecondsPerHour = millisecondsPerDayAt1x / hoursPerDay;

export class RealTimeClock {
  private accrued = 0;

  // Keep the remaining credit between speed changes, pauses and budget-limited callbacks.
  // Hidden time is excluded by the browser adapter.
  elapse(milliseconds: number, speed: Speed, tickBudget = 24): number {
    if (speed === 0) return 0;
    this.accrued += milliseconds * speed;
    const hours = Math.min(tickBudget, Math.floor(this.accrued / millisecondsPerHour));
    this.accrued -= hours * millisecondsPerHour;
    return hours;
  }
}

export function calendarDate(hour: number): Date {
  return new Date(startDate + hour * 3_600_000);
}
