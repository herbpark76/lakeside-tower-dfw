import type { IssueReport } from '../data/types';
import { daysFromNowAt } from '../utils/dateUtils';

// Fictional sample reports so the staff and board views aren't empty.
// The first one belongs to the demo owner, so the owner view shows a report too.
export const mockIssues: IssueReport[] = [
  {
    id: 'issue-sample-1',
    category: 'Plumbing',
    location: 'Unit 402, guest bathroom',
    description: 'Slow drip from the sink faucet, even when fully closed. Not urgent, just wasteful.',
    status: 'acknowledged',
    reportedByUserId: 'demo-owner-a',
    reporterName: 'Sample Resident A',
    reporterUnit: 'Unit 402',
    createdAt: daysFromNowAt(-4, 9, 15),
    updatedAt: daysFromNowAt(-3, 11, 0),
  },
  {
    id: 'issue-sample-2',
    category: 'Common Area',
    location: '7th floor hallway, near the trash chute',
    description: 'One of the ceiling lights flickers on and off through the evening.',
    status: 'in_progress',
    reportedByUserId: 'sample-resident-d',
    reporterName: 'Fictional Resident D',
    reporterUnit: 'Unit 701',
    createdAt: daysFromNowAt(-6, 18, 40),
    updatedAt: daysFromNowAt(-2, 10, 30),
  },
  {
    id: 'issue-sample-3',
    category: 'Garage',
    location: 'P2 level, by space 118',
    description: 'Fob reader at the stairwell door takes several tries before it unlocks.',
    status: 'submitted',
    reportedByUserId: 'sample-resident-h',
    reporterName: 'Fictional Resident H',
    reporterUnit: 'Unit 1105',
    createdAt: daysFromNowAt(-1, 8, 5),
    updatedAt: daysFromNowAt(-1, 8, 5),
  },
];
