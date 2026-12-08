import type { Announcement } from '../data/types';
import { parseInstant } from '../lib/dates';

/** Live = not archived and not scheduled for later. Owners only ever see live posts. */
export function isAnnouncementLive(a: Announcement, now = Date.now()): boolean {
  return !a.archived && (!a.scheduledAt || parseInstant(a.scheduledAt).getTime() <= now);
}

/** Scheduled for a time that hasn't come yet. */
export function isAnnouncementScheduled(a: Announcement, now = Date.now()): boolean {
  return !!a.scheduledAt && parseInstant(a.scheduledAt).getTime() > now;
}
