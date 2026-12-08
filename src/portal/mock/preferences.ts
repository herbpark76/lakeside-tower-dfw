import type { MemberPreferences } from '../data/types';

// Starting preferences for anyone who hasn't saved their own yet.
export const DEFAULT_PREFERENCES: MemberPreferences = {
  notifications: {
    urgent: { email: true, text: true },
    maintenance: { email: true, text: false },
    projects: { email: true, text: false },
    events: { email: true, text: false },
    board: { email: true, text: false },
    documents: { email: false, text: false },
  },
  frequency: 'immediate',
  directory: {
    listed: true,
    shareEmail: true,
    sharePhone: false,
  },
};
