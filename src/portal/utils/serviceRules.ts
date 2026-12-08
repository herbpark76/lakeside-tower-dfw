// Shared rules for Services (reservations, moves, visitors).
// Dates are YYYY-MM-DD strings; times are HH:MM (24h), both in America/Chicago.

import { dayKey } from '../lib/dates';
import type {
  BookableSpace,
  MoveRequest,
  MoveStatus,
  Reservation,
  ReservationStatus,
  TimeWindow,
  VisitorPass,
} from '../data/types';

/** Today's date in the building's time zone. */
export function todayKey(): string {
  return dayKey(new Date().toISOString());
}

/** Add days to a YYYY-MM-DD date (calendar math, no time zone involved). */
export function addDays(ymd: string, days: number): string {
  const [y, m, d] = ymd.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d + days));
  return dt.toISOString().slice(0, 10);
}

/** Whole days from a to b (b - a). */
export function daysBetween(a: string, b: string): number {
  const toUTC = (s: string) => {
    const [y, m, d] = s.split('-').map(Number);
    return Date.UTC(y, m - 1, d);
  };
  return Math.round((toUTC(b) - toUTC(a)) / 86_400_000);
}

/** Weekday (0 = Sunday) of a YYYY-MM-DD date. */
export function weekdayOf(ymd: string): number {
  const [y, m, d] = ymd.split('-').map(Number);
  return new Date(Date.UTC(y, m - 1, d)).getUTCDay();
}

/** "14:30" → "2:30 PM" */
export function formatClock(hhmm: string): string {
  const [h, m] = hhmm.split(':').map(Number);
  const suffix = h >= 12 ? 'PM' : 'AM';
  const h12 = h % 12 === 0 ? 12 : h % 12;
  return m === 0 ? `${h12} ${suffix}` : `${h12}:${String(m).padStart(2, '0')} ${suffix}`;
}

/** "2026-12-08" → "Tue, Dec 8" (no year) or "Tuesday, December 8, 2026" (long). */
export function formatDay(ymd: string, style: 'short' | 'long' = 'short'): string {
  const [y, m, d] = ymd.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d, 12));
  return dt.toLocaleDateString(
    'en-US',
    style === 'short'
      ? { weekday: 'short', month: 'short', day: 'numeric', timeZone: 'UTC' }
      : { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric', timeZone: 'UTC' },
  );
}

// ---------------------------------------------------------------------------
// Reservations
// ---------------------------------------------------------------------------

export const RESERVATION_STATUS: Record<ReservationStatus, { label: string; chip: string }> = {
  requested: { label: 'Requested', chip: 'border-amber-500/20 bg-amber-50 text-amber-700' },
  approved: { label: 'Approved', chip: 'border-green-600/20 bg-green-50 text-green-700' },
  declined: { label: 'Declined', chip: 'border-red-600/20 bg-red-50 text-red-700' },
  cancelled: { label: 'Cancelled', chip: 'border-lake/15 bg-lake/5 text-lake/60' },
};

/** Does the reservation use the space on this day? (Overnight: each night of the stay.) */
export function reservationOnDay(r: Reservation, day: string): boolean {
  if (r.startTime) return r.startDate === day;
  return r.startDate <= day && day < r.endDate;
}

/** Do two reservations of the same space overlap? */
export function reservationsOverlap(a: Reservation, b: Reservation): boolean {
  if (a.spaceId !== b.spaceId) return false;
  if (a.startTime && a.endTime && b.startTime && b.endTime) {
    return a.startDate === b.startDate && a.startTime < b.endTime && b.startTime < a.endTime;
  }
  // Overnight: nights [startDate, endDate) overlap.
  return a.startDate < b.endDate && b.startDate < a.endDate;
}

export function describeReservationTime(r: Reservation): string {
  if (r.startTime && r.endTime) {
    return `${formatDay(r.startDate)}, ${formatClock(r.startTime)} – ${formatClock(r.endTime)}`;
  }
  const nights = daysBetween(r.startDate, r.endDate);
  return `${formatDay(r.startDate)} – ${formatDay(r.endDate)} (${nights} night${nights === 1 ? '' : 's'})`;
}

/** Plain-language check of a new reservation against the space's rules. */
export function checkReservationRules(
  space: BookableSpace,
  r: Pick<Reservation, 'startDate' | 'endDate' | 'startTime' | 'endTime' | 'guests'>,
): string | null {
  if (!r.startDate) return 'Please choose a date.';
  if (r.startDate < todayKey()) return 'Please choose a date that hasn’t passed.';
  if (!r.guests || r.guests < 1) return 'Please enter the number of guests.';
  if (r.guests > space.capacity) {
    return `The ${space.name} holds up to ${space.capacity} ${space.capacity === 1 ? 'guest' : 'guests'}.`;
  }
  if (space.bookingType === 'overnight') {
    const nights = daysBetween(r.startDate, r.endDate);
    if (nights < 1) return 'Please choose at least one night.';
    if (space.maxNights && nights > space.maxNights) {
      return `The ${space.name} can be booked for up to ${space.maxNights} nights.`;
    }
    return null;
  }
  if (!r.startTime || !r.endTime) return 'Please choose a start and end time.';
  if (r.endTime <= r.startTime) return 'The end time needs to be after the start time.';
  const toHours = (t: string) => {
    const [h, m] = t.split(':').map(Number);
    return h + m / 60;
  };
  if (space.openHour !== undefined && toHours(r.startTime) < space.openHour) {
    return `The ${space.name} opens at ${formatClock(`${space.openHour}:00`)}.`;
  }
  if (space.closeHour !== undefined && toHours(r.endTime) > space.closeHour) {
    return `The ${space.name} closes at ${formatClock(`${space.closeHour}:00`)}.`;
  }
  if (space.maxHours && toHours(r.endTime) - toHours(r.startTime) > space.maxHours) {
    return `The ${space.name} can be booked for up to ${space.maxHours} hours at a time.`;
  }
  return null;
}

// ---------------------------------------------------------------------------
// Moves & deliveries
// ---------------------------------------------------------------------------

// Sample windows, for the board to confirm.
export const TIME_WINDOWS: { id: TimeWindow; label: string; hours: string }[] = [
  { id: 'morning', label: 'Morning', hours: '8 AM – 11 AM' },
  { id: 'midday', label: 'Midday', hours: '11 AM – 2 PM' },
  { id: 'afternoon', label: 'Afternoon', hours: '2 PM – 5 PM' },
];

export const MOVE_STATUS: Record<MoveStatus, { label: string; chip: string }> = {
  requested: { label: 'Requested', chip: 'border-amber-500/20 bg-amber-50 text-amber-700' },
  confirmed: { label: 'Confirmed', chip: 'border-green-600/20 bg-green-50 text-green-700' },
  declined: { label: 'Declined', chip: 'border-red-600/20 bg-red-50 text-red-700' },
  completed: { label: 'Completed', chip: 'border-lake/15 bg-lake/5 text-lake/70' },
  cancelled: { label: 'Cancelled', chip: 'border-lake/15 bg-lake/5 text-lake/60' },
};

/** A request holds the service elevator while it's requested or confirmed. */
export function holdsElevator(m: MoveRequest): boolean {
  return m.needsElevator && (m.status === 'requested' || m.status === 'confirmed');
}

// ---------------------------------------------------------------------------
// Visitors
// ---------------------------------------------------------------------------

/** Is this visitor expected on the given day? */
export function visitorExpectedOn(p: VisitorPass, day: string): boolean {
  if (p.status !== 'active') return false;
  if (day < p.startDate || day > p.endDate) return false;
  return !p.recurringWeekly || weekdayOf(day) === weekdayOf(p.startDate);
}

/** Next day on/after `from` that the visitor is expected, or null. */
export function nextVisitDay(p: VisitorPass, from: string): string | null {
  if (p.status !== 'active' || p.endDate < from) return null;
  let day = p.startDate > from ? p.startDate : from;
  for (let i = 0; i < 8 && day <= p.endDate; i++) {
    if (visitorExpectedOn(p, day)) return day;
    day = addDays(day, 1);
  }
  return null;
}

export function describeVisitorDates(p: VisitorPass): string {
  const days = ['Sundays', 'Mondays', 'Tuesdays', 'Wednesdays', 'Thursdays', 'Fridays', 'Saturdays'];
  if (p.recurringWeekly) {
    return `Every week on ${days[weekdayOf(p.startDate)]}, ${formatDay(p.startDate)} – ${formatDay(p.endDate)}`;
  }
  if (p.startDate === p.endDate) return formatDay(p.startDate);
  return `${formatDay(p.startDate)} – ${formatDay(p.endDate)}`;
}
