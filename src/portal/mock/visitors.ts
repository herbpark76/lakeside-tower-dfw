import type { VisitorPass } from '../data/types';
import { daysFromNow, daysFromNowAt } from '../utils/dateUtils';

const stamp = (d: number) => ({ createdAt: daysFromNowAt(d, 8), updatedAt: daysFromNowAt(d, 8) });
const OWNER = { userId: 'demo-owner-a', residentName: 'Sample Resident A', unit: 'Unit 402' };

// Fictional visitors, relative to today. The weekly cleaner started 14 days
// ago, so they're always expected today.
export const mockVisitors: VisitorPass[] = [
  { id: 'vis-1', visitorName: 'Sample Cleaning Service', type: 'Cleaner', startDate: daysFromNow(-14), endDate: daysFromNow(90), recurringWeekly: true, allowEntry: true, notes: 'Two people. Usually arrive around 9 AM.', status: 'active', checkIns: {}, ...OWNER, ...stamp(-14) },
  { id: 'vis-2', visitorName: 'Fictional Guest Q', type: 'Guest', startDate: daysFromNow(3), endDate: daysFromNow(5), recurringWeekly: false, allowEntry: false, notes: 'Staying with me for the weekend.', status: 'active', checkIns: {}, ...OWNER, ...stamp(-2) },
  { id: 'vis-3', visitorName: 'Sample HVAC Technician', type: 'Contractor', startDate: daysFromNow(-10), endDate: daysFromNow(-10), recurringWeekly: false, allowEntry: true, notes: 'Thermostat replacement.', status: 'active', checkIns: { [daysFromNow(-10)]: daysFromNowAt(-10, 10, 12) }, ...OWNER, ...stamp(-12) },
  { id: 'vis-4', visitorName: 'Fictional Guest R', type: 'Guest', startDate: daysFromNow(0), endDate: daysFromNow(0), recurringWeekly: false, allowEntry: false, notes: '', status: 'active', checkIns: {}, userId: 'sample-608', residentName: 'Fictional Resident C', unit: 'Unit 608', ...stamp(-1) },
  { id: 'vis-5', visitorName: 'Example Appliance Delivery', type: 'Delivery', startDate: daysFromNow(0), endDate: daysFromNow(0), recurringWeekly: false, allowEntry: true, notes: 'Dishwasher install. OK to let them in.', status: 'active', checkIns: {}, userId: 'sample-1105', residentName: 'Fictional Resident H', unit: 'Unit 1105', ...stamp(-3) },
  { id: 'vis-6', visitorName: 'Sample Electrician', type: 'Contractor', startDate: daysFromNow(0), endDate: daysFromNow(2), recurringWeekly: false, allowEntry: false, notes: 'Owner will be home.', status: 'active', checkIns: {}, userId: 'sample-1504', residentName: 'Fictional Resident J', unit: 'Unit 1504', ...stamp(-2) },
  { id: 'vis-7', visitorName: 'Fictional Guest S', type: 'Guest', startDate: daysFromNow(1), endDate: daysFromNow(1), recurringWeekly: false, allowEntry: false, notes: '', status: 'active', checkIns: {}, userId: 'demo-board-b', residentName: 'Demo Board Member', unit: 'Unit 901', ...stamp(-1) },
];
