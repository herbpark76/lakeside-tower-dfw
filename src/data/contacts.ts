export interface ContactEntry {
  id: string;
  name: string;
  for: string;
  phone?: string;
  email?: string;
  hours?: string;
  note?: string;
}

// Shared, public-facing contacts only. Never add an individual's name, direct line or personal address.
export const contacts: ContactEntry[] = [
  {
    id: 'frontdesk',
    name: 'Front desk & concierge',
    for: 'Deliveries, guest access, day-to-day help.',
    phone: '(817) 717-7778',
    email: 'lakeside.concierge@fsresidential.com',
  },
  {
    id: 'management',
    name: 'Management office, FirstService Residential',
    for: 'Accounts, billing, maintenance requests, documents.',
    note: 'Direct contact details are coming soon.',
  },
];
