import type { Poll, PollResponse } from '../data/types';
import { daysFromNow, daysFromNowAt } from '../utils/dateUtils';
import { toChicagoISO } from '../lib/dates';

// Polls close at 11:59 PM building time on their closing day.
const closesOn = (days: number) => toChicagoISO(daysFromNow(days), '23:59');

export const mockPolls: Poll[] = [
  {
    id: 'poll-pool-hours',
    question: 'Should summer pool hours run until 10 PM?',
    description: 'The pool currently closes at 9 PM. Staying open later would add about an hour of staffing each evening from Memorial Day to Labor Day.',
    choices: [
      { id: 'yes', label: 'Yes, open until 10 PM' },
      { id: 'no', label: 'No, keep 9 PM' },
      { id: 'weekends', label: 'Only on Fridays and Saturdays' },
    ],
    closesAt: closesOn(5),
    showResultsBeforeClose: true,
    createdBy: 'Demo Board President',
    createdAt: daysFromNowAt(-6, 9),
  },
  {
    id: 'poll-holiday-party',
    question: 'Which date works best for the winter party?',
    description: 'The Social Committee is choosing a date for the Club Room party. Results will be shared when the poll closes.',
    choices: [
      { id: 'fri', label: 'Friday evening' },
      { id: 'sat', label: 'Saturday evening' },
      { id: 'sun', label: 'Sunday afternoon' },
    ],
    closesAt: closesOn(12),
    showResultsBeforeClose: false,
    createdBy: 'Demo Lifestyle Manager',
    createdAt: daysFromNowAt(-3, 14),
  },
  {
    id: 'poll-lobby-art',
    question: 'Lobby art refresh: which direction should we take?',
    description: 'The board asked owners for a general direction before requesting proposals.',
    choices: [
      { id: 'lake', label: 'Lake and nature photography' },
      { id: 'local', label: 'Work by local North Texas artists' },
      { id: 'abstract', label: 'Modern abstract pieces' },
      { id: 'keep', label: 'Keep what we have' },
    ],
    closesAt: closesOn(-10),
    showResultsBeforeClose: true,
    createdBy: 'Demo Board Secretary',
    createdAt: daysFromNowAt(-30, 10),
  },
];

// Fictional unit numbers for sample responses (none is Unit 402, the demo owner).
const UNITS = [
  '203', '205', '301', '304', '305', '401', '404', '501', '503', '602', '605', '608', '701', '703',
  '704', '801', '805', '806', '902', '904', '1001', '1003', '1102', '1104', '1105', '1202', '1205',
  '1301', '1303', '1402', '1504', '1601',
];

function spread(pollId: string, pattern: string[], count: number, daysAgo: number): PollResponse[] {
  return UNITS.slice(0, count).map((u, i) => ({
    pollId,
    unit: `Unit ${u}`,
    choiceId: pattern[i % pattern.length],
    answeredBy: `Resident of Unit ${u}`,
    respondedAt: daysFromNowAt(-Math.max(0, daysAgo - (i % daysAgo || 0)), 8 + (i % 12)),
  }));
}

export const mockPollResponses: PollResponse[] = [
  ...spread('poll-pool-hours', ['yes', 'yes', 'weekends', 'no', 'yes', 'weekends', 'yes'], 19, 5),
  ...spread('poll-holiday-party', ['sat', 'fri', 'sat', 'sun', 'sat'], 11, 3),
  { pollId: 'poll-holiday-party', unit: 'Unit 402', choiceId: 'fri', answeredBy: 'Sample Resident A', respondedAt: daysFromNowAt(-1, 19) },
  ...spread('poll-lobby-art', ['lake', 'local', 'lake', 'abstract', 'local', 'lake', 'keep', 'local'], 31, 10),
  { pollId: 'poll-lobby-art', unit: 'Unit 402', choiceId: 'local', answeredBy: 'Sample Resident A', respondedAt: daysFromNowAt(-20, 20) },
];
