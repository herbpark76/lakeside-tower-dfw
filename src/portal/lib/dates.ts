// Centralized date utilities for the portal. All operations are in America/Chicago.
// This is the SINGLE source of truth for day/month keys and date formatting
// used by the month grid, list grouping, flyer, and home page.

const TZ = 'America/Chicago';
const PAD = (n: number) => String(n).padStart(2, '0');

// ---------------------------------------------------------------------------
// Reading and writing Central time without depending on the DEVICE's time zone.
//
// Never build a Date from a string without an offset (e.g. new Date('2026-12-20T09:00'))
// and never use getHours()/setHours(): both use the device's zone, which differs
// between residents' phones (Central) and test machines (often UTC).
// ---------------------------------------------------------------------------

const WALL_FMT = new Intl.DateTimeFormat('en-US', {
  timeZone: TZ,
  hourCycle: 'h23',
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
  hour: '2-digit',
  minute: '2-digit',
  second: '2-digit',
});

/** Chicago's UTC offset in minutes (-360 in CST, -300 in CDT) at a given instant. */
function chicagoOffsetMinutes(ms: number): number {
  const parts = WALL_FMT.formatToParts(new Date(ms));
  const get = (type: string) => parseInt(parts.find((p) => p.type === type)?.value ?? '0', 10);
  const wallAsUTC = Date.UTC(get('year'), get('month') - 1, get('day'), get('hour') % 24, get('minute'), get('second'));
  return Math.round((wallAsUTC - Math.floor(ms / 1000) * 1000) / 60000);
}

/**
 * Treat a date ("2026-12-20") and time ("09:00") as Central wall-clock time and
 * return the UTC offset that applies then. Handles CST and CDT. At the spring-forward
 * gap (2:00–2:59 AM, which doesn't exist) the result moves forward an hour; at the
 * fall-back overlap (1:00–1:59 AM, which happens twice) the first, CDT, one is used.
 */
function chicagoOffsetForWall(date: string, time: string): number {
  const [y, m, d] = date.split('-').map(Number);
  const [h, mi] = (time || '00:00').split(':').map(Number);
  const wallAsUTC = Date.UTC(y, m - 1, d, h || 0, mi || 0);
  const first = chicagoOffsetMinutes(wallAsUTC);
  const second = chicagoOffsetMinutes(wallAsUTC - first * 60000);
  return second;
}

function formatOffset(offsetMin: number): string {
  const sign = offsetMin >= 0 ? '+' : '-';
  const abs = Math.abs(offsetMin);
  return `${sign}${PAD(Math.floor(abs / 60))}:${PAD(abs % 60)}`;
}

/**
 * Convert a date + time entered as Central time to an ISO string with the right
 * America/Chicago offset. Gives the same answer on every device, whatever its zone.
 * "2026-12-20" + "09:00" → "2026-12-20T09:00:00-06:00"
 * "2026-07-04" + "18:00" → "2026-07-04T18:00:00-05:00"
 */
export function toChicagoISO(date: string, time: string): string {
  if (!date) return '';
  const hhmm = (time || '00:00').slice(0, 5);
  return `${date}T${hhmm}:00${formatOffset(chicagoOffsetForWall(date, hhmm))}`;
}

/**
 * Turn any date string the portal stores into an exact moment, the same way on
 * every device:
 *  - with an offset or Z ("…T09:00:00-06:00"): read as given;
 *  - with a time but no offset ("2026-12-20T09:00"): read as Central time;
 *  - date only ("2026-12-20"): noon Central that day, so it stays on that date.
 */
export function parseInstant(iso: string): Date {
  if (/^\d{4}-\d{2}-\d{2}$/.test(iso)) return new Date(toChicagoISO(iso, '12:00'));
  if (/(Z|[+-]\d{2}:?\d{2})$/i.test(iso)) return new Date(iso);
  const m = /^(\d{4}-\d{2}-\d{2})T(\d{2}:\d{2})/.exec(iso);
  if (m) return new Date(toChicagoISO(m[1], m[2]));
  return new Date(iso);
}

/** Today's date in Chicago as YYYY-MM-DD. */
export function chicagoTodayKey(now: Date = new Date()): string {
  return dayKey(now.toISOString());
}

/** Parse an ISO datetime string (or date-only) and return its parts in Chicago tz. */
function tzParts(iso: string): { year: number; month: number; day: number; weekday: number } {
  const d = parseInstant(iso);
  const fmt = new Intl.DateTimeFormat('en-US', {
    timeZone: TZ,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    weekday: 'short',
  });
  const parts = fmt.formatToParts(d);
  const get = (type: string) => parts.find((p) => p.type === type)?.value ?? '';
  const weekdayMap: Record<string, number> = {
    Sun: 0, Mon: 1, Tue: 2, Wed: 3, Thu: 4, Fri: 5, Sat: 6,
  };
  return {
    year: parseInt(get('year'), 10),
    month: parseInt(get('month'), 10),
    day: parseInt(get('day'), 10),
    weekday: weekdayMap[get('weekday')] ?? 0,
  };
}

/** Day key in YYYY-MM-DD format, in Chicago tz. Accepts ISO datetime or date-only. */
export function dayKey(iso: string): string {
  const { year, month, day } = tzParts(iso);
  return `${year}-${PAD(month)}-${PAD(day)}`;
}

/** Month key in YYYY-MM format, in Chicago tz. Accepts ISO datetime or date-only. */
export function monthKey(iso: string): string {
  const { year, month } = tzParts(iso);
  return `${year}-${PAD(month)}`;
}

/** Build a month key from numeric year/month (month is 0-indexed). */
export function monthKeyFromNums(year: number, month: number): string {
  return `${year}-${PAD(month + 1)}`;
}

/** Format a YYYY-MM month key as "October 2026". */
export function formatMonthHeading(ym: string): string {
  const [y, m] = ym.split('-').map(Number);
  return new Date(y, m - 1, 1).toLocaleDateString('en-US', {
    month: 'long',
    year: 'numeric',
  });
}

/** Parse a ?month=YYYY-MM URL param. Returns null if invalid. */
export function parseMonthParam(param: string | null): { year: number; month: number } | null {
  if (!param) return null;
  const match = /^(\d{4})-(\d{2})$/.exec(param);
  if (!match) return null;
  const y = parseInt(match[1], 10);
  const m = parseInt(match[2], 10);
  if (m < 1 || m > 12) return null;
  return { year: y, month: m - 1 };
}

/** Build a YYYY-MM-DD key from a Date object (local, not tz-converted — for calendar grid). */
export function dayKeyFromDate(d: Date): string {
  return `${d.getFullYear()}-${PAD(d.getMonth() + 1)}-${PAD(d.getDate())}`;
}

/** Get the weekday (0=Sun) for an ISO datetime in Chicago tz. */
export function weekdayInTZ(iso: string): number {
  return tzParts(iso).weekday;
}

/** Format an ISO datetime as a short time in Chicago tz. */
export function formatTimeInTZ(iso: string): string {
  return parseInstant(iso).toLocaleTimeString('en-US', {
    hour: 'numeric',
    minute: '2-digit',
    timeZone: TZ,
  });
}

/** Format an ISO datetime as a short month + day in Chicago tz (e.g. "Oct 3"). */
export function formatMonthDayInTZ(iso: string): string {
  return parseInstant(iso).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    timeZone: TZ,
  });
}

/** Format an ISO date string as a short weekday in Chicago tz (e.g. "Sat"). */
export function formatWeekdayInTZ(iso: string): string {
  return parseInstant(iso).toLocaleDateString('en-US', {
    weekday: 'short',
    timeZone: TZ,
  });
}

/** Format a date (YYYY-MM-DD, or a full datetime) as a long date (e.g. "October 3, 2026"). */
export function formatDateLong(iso: string): string {
  return parseInstant(iso).toLocaleDateString('en-US', {
    month: 'long',
    day: 'numeric',
    year: 'numeric',
    timeZone: TZ,
  });
}

/** Format an ISO datetime as a long weekday + month + day in Chicago tz. */
export function formatWeekdayLongInTZ(iso: string): string {
  return parseInstant(iso).toLocaleDateString('en-US', {
    weekday: 'long',
    timeZone: TZ,
  });
}

/** Get month name from 0-indexed month number. */
export function getMonthName(monthIndex: number): string {
  return new Date(2000, monthIndex, 1).toLocaleDateString('en-US', { month: 'long' });
}

/** Format an ISO datetime range as a human-readable string in Chicago tz. */
export function formatEventRange(start: string, end: string | undefined): string {
  const s = parseInstant(start);
  const e = end ? parseInstant(end) : null;
  const sDate = s.toLocaleDateString('en-US', {
    weekday: 'long', month: 'long', day: 'numeric', timeZone: TZ,
  });
  const sTime = s.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit', timeZone: TZ });
  if (e && end) {
    const sameDay = dayKey(start) === dayKey(end);
    if (sameDay) {
      const eTime = e.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit', timeZone: TZ });
      return `${sDate}, ${sTime} – ${eTime}`;
    }
    const eDate = e.toLocaleDateString('en-US', {
      weekday: 'short', month: 'short', day: 'numeric', timeZone: TZ,
    });
    const eTime2 = e.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit', timeZone: TZ });
    return `${sDate}, ${sTime} – ${eDate}, ${eTime2}`;
  }
  return sDate;
}

/** "Sunday, December 13, 9:00 AM" in Chicago tz. */
export function formatDateTimeInTZ(iso: string): string {
  return parseInstant(iso).toLocaleString('en-US', {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
    timeZone: TZ,
  });
}
