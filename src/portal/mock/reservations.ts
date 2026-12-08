import type { Reservation } from '../data/types';
import { daysFromNow, daysFromNowAt } from '../utils/dateUtils';

type Who = Pick<Reservation, 'userId' | 'residentName' | 'unit'>;
const OWNER: Who = { userId: 'demo-owner-a', residentName: 'Sample Resident A', unit: 'Unit 402' };
const BOARD: Who = { userId: 'demo-board-b', residentName: 'Demo Board Member', unit: 'Unit 901' };
const res = (unit: string, name: string): Who => ({ userId: `sample-${unit}`, residentName: name, unit: `Unit ${unit}` });

const stamp = (d: number) => ({ createdAt: daysFromNowAt(d, 10), updatedAt: daysFromNowAt(d, 10) });

// Fictional sample reservations, relative to today.
export const mockReservations: Reservation[] = [
  { id: 'resv-1', spaceId: 'space-guest-suite-a', startDate: daysFromNow(1), endDate: daysFromNow(3), guests: 2, notes: 'Parents visiting for the weekend.', status: 'approved', ...res('608', 'Fictional Resident C'), ...stamp(-6) },
  { id: 'resv-2', spaceId: 'space-guest-suite-a', startDate: daysFromNow(5), endDate: daysFromNow(8), guests: 2, notes: '', status: 'approved', ...res('1001', 'Fictional Resident G'), ...stamp(-4) },
  { id: 'resv-3', spaceId: 'space-guest-suite-b', startDate: daysFromNow(9), endDate: daysFromNow(11), guests: 3, notes: 'Sister and her two kids.', status: 'requested', ...OWNER, ...stamp(-1) },
  { id: 'resv-4', spaceId: 'space-club-room', startDate: daysFromNow(2), endDate: daysFromNow(2), startTime: '18:00', endTime: '22:00', guests: 30, notes: 'Birthday dinner, catered.', status: 'approved', ...res('805', 'Fictional Resident E'), ...stamp(-9) },
  { id: 'resv-5', spaceId: 'space-wine-room', startDate: daysFromNow(4), endDate: daysFromNow(4), startTime: '19:00', endTime: '21:00', guests: 8, notes: 'Small tasting with neighbors.', status: 'approved', ...OWNER, ...stamp(-5) },
  { id: 'resv-6', spaceId: 'space-wine-room', startDate: daysFromNow(6), endDate: daysFromNow(6), startTime: '18:00', endTime: '20:00', guests: 6, notes: '', status: 'approved', ...BOARD, ...stamp(-3) },
  { id: 'resv-7', spaceId: 'space-screening-room', startDate: daysFromNow(3), endDate: daysFromNow(3), startTime: '19:00', endTime: '22:00', guests: 10, notes: 'Football watch party.', status: 'requested', ...res('1105', 'Fictional Resident H'), ...stamp(-1) },
  { id: 'resv-8', spaceId: 'space-golf-simulator', startDate: daysFromNow(1), endDate: daysFromNow(1), startTime: '17:00', endTime: '19:00', guests: 3, notes: '', status: 'approved', ...res('1504', 'Fictional Resident J'), ...stamp(-2) },
  { id: 'resv-9', spaceId: 'space-golf-simulator', startDate: daysFromNow(1), endDate: daysFromNow(1), startTime: '18:00', endTime: '19:00', guests: 2, notes: '', status: 'declined', staffNote: 'That hour is already booked. Could you try 7 PM?', ...res('701', 'Fictional Resident D'), ...stamp(-2) },
  { id: 'resv-10', spaceId: 'space-club-room', startDate: daysFromNow(-10), endDate: daysFromNow(-10), startTime: '14:00', endTime: '17:00', guests: 20, notes: 'Holiday open house.', status: 'approved', ...OWNER, ...stamp(-20) },
  { id: 'resv-11', spaceId: 'space-golf-simulator', startDate: daysFromNow(2), endDate: daysFromNow(2), startTime: '08:00', endTime: '09:30', guests: 2, notes: '', status: 'requested', ...res('305', 'Fictional Board Member B'), ...stamp(0) },
];
