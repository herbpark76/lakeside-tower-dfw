import type { Meeting } from '../data/types';
import { daysFromNow } from '../utils/dateUtils';
import { toChicagoISO } from '../lib/dates';

// Times are pinned to the building's time zone so they read the same everywhere.
const at = (days: number, hour: number, minute = 0) =>
  toChicagoISO(daysFromNow(days), `${String(hour).padStart(2, '0')}:${String(minute).padStart(2, '0')}`);

// Fictional sample meetings, relative to today. Documents point at these ids
// through `relatedMeetingId` (see documents.ts).
export const mockMeetings: Meeting[] = [
  {
    id: 'meeting-town-hall',
    title: 'Fire Safety Town Hall',
    type: 'Town Hall',
    startsAt: at(-3, 18, 30),
    endsAt: at(-3, 20, 0),
    location: 'Club Room',
    agenda: `1. Welcome from the board\n2. How high-rise fire safety works in our building\n3. Evacuation and shelter-in-place: what to do\n4. The Safety Implementation Plan\n5. Owner questions`,
    recap: `About 45 owners attended in person and online. The presentation covered how the building's sprinklers, alarms and stairwells work together, and when to stay in your unit versus leave.\n\nThe board shared a draft **Safety Implementation Plan**. It's a living document and will be updated as items are completed. Slides and a resident FAQ are below.`,
  },
  {
    id: 'meeting-board-last',
    title: 'Monthly Board Meeting',
    type: 'Board Meeting',
    startsAt: at(-30, 18, 0),
    endsAt: at(-30, 19, 30),
    location: 'Club Room and online',
    agenda: `1. Call to order\n2. Approval of last month's minutes\n3. Financial report\n4. Garage epoxy project update\n5. Owner comments\n6. Adjourn`,
    recap: `The board approved last month's minutes and reviewed the monthly financials. The garage epoxy project was approved to begin with the 2nd-floor garage. Full minutes are below.`,
  },
  {
    id: 'meeting-board-next',
    title: 'Monthly Board Meeting',
    type: 'Board Meeting',
    startsAt: at(12, 18, 0),
    endsAt: at(12, 19, 30),
    location: 'Club Room and online',
    agenda: `1. Call to order\n2. Approval of last month's minutes\n3. Financial report and draft budget\n4. Pool pump replacement wrap-up\n5. Owner comments\n6. Adjourn`,
  },
  {
    id: 'meeting-social-committee',
    title: 'Social Committee Planning',
    type: 'Committee',
    startsAt: at(5, 10, 0),
    endsAt: at(5, 11, 0),
    location: 'Wine Room',
    agenda: `1. Holiday party recap\n2. Spring event ideas\n3. Volunteers for the Save the Dates flyer`,
  },
  {
    id: 'meeting-annual-last',
    title: 'Annual Owners Meeting',
    type: 'Annual Meeting',
    startsAt: at(-200, 18, 0),
    endsAt: at(-200, 20, 0),
    location: 'Club Room',
    agenda: `1. Quorum and call to order\n2. President's report\n3. Year in review and budget\n4. Board election results\n5. Owner forum`,
    recap: `Owners heard the president's report and the year's financial summary. Election results were announced and the new board was seated.`,
  },
];
