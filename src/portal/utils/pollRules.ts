import type { Poll, PollResponse } from '../data/types';
import { parseInstant } from '../lib/dates';

/** Lakeside Tower has 55 residences; each unit gets one answer per poll. */
export const TOTAL_UNITS = 55;

export function isPollOpen(poll: Poll, now = Date.now()): boolean {
  return parseInstant(poll.closesAt).getTime() > now;
}

/** Owners see results early only if the poll allows it. Board and staff always can. */
export function canSeeResults(poll: Poll, role: string | undefined): boolean {
  return role === 'board' || role === 'staff' || !isPollOpen(poll) || poll.showResultsBeforeClose;
}

export interface Tally {
  choiceId: string;
  label: string;
  count: number;
  percent: number; // 0–100, rounded
}

export function tallyPoll(poll: Poll, responses: PollResponse[]): { tallies: Tally[]; total: number } {
  const total = responses.length;
  const tallies = poll.choices.map((c) => {
    const count = responses.filter((r) => r.choiceId === c.id).length;
    return { choiceId: c.id, label: c.label, count, percent: total ? Math.round((count / total) * 100) : 0 };
  });
  return { tallies, total };
}
