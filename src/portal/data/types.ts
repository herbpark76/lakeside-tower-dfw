export type AnnouncementCategory =
  | 'General'
  | 'Maintenance'
  | 'Projects'
  | 'Billing'
  | 'Safety'
  | 'Board';

export interface Attachment {
  id: string;
  title: string;
  fileSizeLabel: string;
}

export interface Announcement {
  id: string;
  title: string;
  body: string; // markdown
  category: AnnouncementCategory;
  publishedAt: string; // ISO date
  pinned: boolean;
  authorName: string;
  authorTitle: string;
  updatedAt?: string; // ISO date
  attachments?: Attachment[];
}

export type EventCategory =
  | 'Holidays'
  | 'HOA Sponsored'
  | 'Resident Sponsored'
  | 'Board/Committee'
  | 'Neighborhood';

export type EventStatus = 'scheduled' | 'cancelled';

export interface PortalEvent {
  id: string;
  title: string;
  description: string; // markdown
  category: EventCategory;
  startsAt: string; // ISO datetime
  endsAt?: string; // ISO datetime
  location: string;
  locationTBD?: boolean;
  offsite?: boolean;
  recurring?: boolean;
  recurringLabel?: string;
  rsvpRequired: boolean;
  rsvpDeadline?: string; // ISO datetime
  capacity?: number;
  allowGuests: boolean;
  potluck?: boolean;
  bringNote?: string;
  externalRsvpUrl?: string;
  organizerName: string;
  status: EventStatus;
}

export type RsvpStatus = 'going' | 'maybe' | 'not_going' | 'waitlist';

export interface Rsvp {
  eventId: string;
  userId: string;
  displayName: string;
  unit: string;
  status: RsvpStatus;
  guests: number;
  potluckItem?: string;
  note?: string;
  respondedAt: string; // ISO datetime
}

export type AmenityStatusType = 'open' | 'closed' | 'limited';

export interface AmenityStatus {
  id: string;
  amenity: string;
  status: AmenityStatusType;
  message?: string;
  until?: string; // ISO date
  updatedAt: string; // ISO date
}

export type ProjectStatus = 'planned' | 'in_progress' | 'complete';

export interface ProjectUpdate {
  date: string; // ISO date
  text: string;
}

export interface Project {
  id: string;
  title: string;
  summary: string;
  status: ProjectStatus;
  updates: ProjectUpdate[];
  targetDate?: string; // ISO date
}

export type DocumentCategory =
  | 'Governing Documents'
  | 'Meetings'
  | 'Safety & Emergency'
  | 'Projects'
  | 'Financials'
  | 'Forms';

export interface PortalDocument {
  id: string;
  title: string;
  category: DocumentCategory;
  date: string; // ISO date
  fileSizeLabel: string;
  updatedAt?: string; // ISO date
  isLivingDocument?: boolean;
  relatedMeetingId?: string;
}

export interface DirectoryEntry {
  id: string;
  displayName: string;
  unit: string;
  email?: string;
  phone?: string;
  isBoard: boolean;
  boardTitle?: string;
  isStaff: boolean;
  staffTitle?: string;
  showInDirectory: boolean;
  /** Portal user this entry belongs to, if any. Their Preferences control the listing. */
  userId?: string;
}

/** Fields staff can change on an amenity from the Building page. */
export type AmenityStatusPatch = Partial<Pick<AmenityStatus, 'status' | 'message' | 'until'>>;

export type IssueCategory =
  | 'Plumbing'
  | 'Electrical'
  | 'Heating & Cooling'
  | 'Elevator'
  | 'Common Area'
  | 'Garage'
  | 'Amenity'
  | 'Other';

export type IssueStatus = 'submitted' | 'acknowledged' | 'in_progress' | 'resolved';

export interface IssueReport {
  id: string;
  category: IssueCategory;
  location: string;
  description: string;
  status: IssueStatus;
  reportedByUserId: string;
  reporterName: string;
  reporterUnit: string;
  createdAt: string; // ISO datetime
  updatedAt: string; // ISO datetime
}

export interface NewIssueInput {
  category: IssueCategory;
  location: string;
  description: string;
  reportedByUserId: string;
  reporterName: string;
  reporterUnit: string;
}

export type NotificationTopic =
  | 'urgent'
  | 'maintenance'
  | 'projects'
  | 'events'
  | 'board'
  | 'documents';

export type NotificationChannel = 'email' | 'text';

export type NotificationFrequency = 'immediate' | 'daily' | 'weekly';

export interface DirectoryListingPreferences {
  listed: boolean;
  shareEmail: boolean;
  sharePhone: boolean;
}

export interface MemberPreferences {
  notifications: Record<NotificationTopic, Record<NotificationChannel, boolean>>;
  frequency: NotificationFrequency;
  directory: DirectoryListingPreferences;
  savedAt?: string; // ISO datetime
}
