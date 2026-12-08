// All sample dates are generated relative to "today" so the demo always looks current.
// "Today" is today in Chicago, and all the math is calendar math, so the sample data
// comes out the same whatever time zone the device is set to.

import { chicagoTodayKey, toChicagoISO } from '../lib/dates';

const PAD = (n: number) => String(n).padStart(2, '0');

/** Add days to a YYYY-MM-DD key (no time zone involved). */
function addDaysKey(ymd: string, days: number): string {
  const [y, m, d] = ymd.split('-').map(Number);
  return new Date(Date.UTC(y, m - 1, d + days)).toISOString().slice(0, 10);
}

/** Weekday (0=Sun) of a YYYY-MM-DD key (no time zone involved). */
function weekdayOfKey(ymd: string): number {
  const [y, m, d] = ymd.split('-').map(Number);
  return new Date(Date.UTC(y, m - 1, d)).getUTCDay();
}

/** A YYYY-MM-DD key as a Date at noon UTC, for formatting with timeZone: 'UTC'. */
function keyAsUTCNoon(ymd: string): Date {
  return new Date(`${ymd}T12:00:00Z`);
}

export const TODAY_ISO = chicagoTodayKey();

/** Days from today as an ISO date string (YYYY-MM-DD). */
export function daysFromNow(days: number): string {
  return addDaysKey(TODAY_ISO, days);
}

/** Days from today at a Central-time hour/minute, as an ISO datetime with the Chicago offset. */
export function daysFromNowAt(days: number, hour: number, minute = 0): string {
  return toChicagoISO(daysFromNow(days), `${PAD(hour)}:${PAD(minute)}`);
}

/**
 * Next occurrence of a given weekday (0=Sun … 6=Sat), as YYYY-MM-DD.
 * By default, if today IS that weekday, returns today.
 * If strictlyAfterToday is true, always returns the next occurrence
 * (7 days from today when today is that weekday).
 */
export function nextWeekdayDate(
  weekday: number,
  opts?: { strictlyAfterToday?: boolean },
): string {
  let diff = (weekday - weekdayOfKey(TODAY_ISO) + 7) % 7;
  if (opts?.strictlyAfterToday && diff === 0) diff = 7;
  return addDaysKey(TODAY_ISO, diff);
}

/** Next occurrence of a given weekday at a Central-time hour (ISO datetime with offset). */
export function nextWeekdayAt(
  weekday: number,
  hour: number,
  minute = 0,
  opts?: { strictlyAfterToday?: boolean },
): string {
  return toChicagoISO(nextWeekdayDate(weekday, opts), `${PAD(hour)}:${PAD(minute)}`);
}

/** Format a date as a weekday name for inline text (e.g. "Thursday"). */
export function weekdayName(isoDate: string): string {
  return keyAsUTCNoon(isoDate.slice(0, 10)).toLocaleDateString('en-US', { weekday: 'long', timeZone: 'UTC' });
}

/** Format a date as a short weekday + month/day for inline text. */
export function shortDate(isoDate: string): string {
  return keyAsUTCNoon(isoDate.slice(0, 10)).toLocaleDateString('en-US', {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
    timeZone: 'UTC',
  });
}

/** Returns the weekday (0–6) for a given ISO date string. */
export function getWeekday(isoDate: string): number {
  return weekdayOfKey(isoDate.slice(0, 10));
}

/**
 * The sample events were written as an October 2026 calendar. This moves a date or
 * datetime from that calendar by whole weeks (so weekdays stay the same) so that
 * October 1 lands 7 to 13 days ago: a few events are just past and most are coming up.
 * Times are Central. Returns "YYYY-MM-DD" for a date, or an ISO datetime with offset.
 */
const SAMPLE_MONTH_START = '2026-10-01';
const dayNumber = (ymd: string) => {
  const [y, m, d] = ymd.split('-').map(Number);
  return Date.UTC(y, m - 1, d) / 86400000;
};
const SAMPLE_SHIFT_DAYS =
  7 * Math.ceil((dayNumber(TODAY_ISO) - 13 - dayNumber(SAMPLE_MONTH_START)) / 7);

export function fromSampleMonth(value: string): string {
  const [date, time] = value.split('T');
  const moved = addDaysKey(date, SAMPLE_SHIFT_DAYS);
  return time ? toChicagoISO(moved, time.slice(0, 5)) : moved;
}
