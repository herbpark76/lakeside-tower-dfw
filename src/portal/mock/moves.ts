import type { MoveRequest } from '../data/types';
import { daysFromNow, daysFromNowAt } from '../utils/dateUtils';

const stamp = (d: number) => ({ createdAt: daysFromNowAt(d, 9), updatedAt: daysFromNowAt(d, 9) });

// Fictional sample requests, relative to today. Company names are made up.
export const mockMoves: MoveRequest[] = [
  { id: 'move-1', type: 'Move In', date: daysFromNow(2), window: 'morning', company: 'Sample Moving Co.', needsElevator: true, notes: 'About 40 boxes and a piano.', status: 'confirmed', userId: 'sample-1202', residentName: 'Fictional Resident I', unit: 'Unit 1202', ...stamp(-8) },
  { id: 'move-2', type: 'Contractor Load-In', date: daysFromNow(2), window: 'afternoon', company: 'Example Flooring Co.', needsElevator: true, notes: 'Hardwood flooring materials.', status: 'requested', userId: 'sample-902', residentName: 'Fictional Resident F', unit: 'Unit 902', ...stamp(-1) },
  { id: 'move-3', type: 'Large Delivery', date: daysFromNow(5), window: 'afternoon', company: 'Example Furniture Co.', needsElevator: true, notes: 'New sofa and dining table.', status: 'requested', userId: 'demo-owner-a', residentName: 'Sample Resident A', unit: 'Unit 402', ...stamp(-1) },
  { id: 'move-4', type: 'Large Delivery', date: daysFromNow(1), window: 'midday', company: 'Example Appliance Store', needsElevator: false, notes: 'Washer and dryer, fits in the main elevator.', status: 'confirmed', userId: 'sample-608', residentName: 'Fictional Resident C', unit: 'Unit 608', ...stamp(-4) },
  { id: 'move-5', type: 'Move Out', date: daysFromNow(-6), window: 'morning', company: 'Sample Moving Co.', needsElevator: true, notes: '', status: 'completed', userId: 'sample-501', residentName: 'Fictional Resident B', unit: 'Unit 501', ...stamp(-15) },
];
