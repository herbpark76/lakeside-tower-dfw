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
  /** Set when a post is scheduled: it stays hidden from owners until this ISO datetime. */
  scheduledAt?: string;
  /** Archived posts are hidden from owners; staff and board can restore them. */
  archived?: boolean;
}

export type AnnouncementInput = Omit<Announcement, 'id'>;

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

// ---------------------------------------------------------------------------
// Amenity Reservations
// ---------------------------------------------------------------------------

/** 'overnight' spaces book by the night; 'timeblock' spaces book hours on one day. */
export type BookingType = 'overnight' | 'timeblock';

export interface BookableSpace {
  id: string;
  name: string;
  description: string;
  capacity: number; // max guests
  bookingType: BookingType;
  /** Overnight spaces: most nights per stay. */
  maxNights?: number;
  /** Time-block spaces: earliest start / latest end hour (24h) and longest block. */
  openHour?: number;
  closeHour?: number;
  maxHours?: number;
  rule: string; // plain-language booking rule
}

export type ReservationStatus = 'requested' | 'approved' | 'declined' | 'cancelled';

export interface Reservation {
  id: string;
  spaceId: string;
  /** YYYY-MM-DD. For overnight stays, the first night. */
  startDate: string;
  /** YYYY-MM-DD. For overnight stays, the check-out day; same as startDate for time blocks. */
  endDate: string;
  /** HH:MM (24h, America/Chicago). Time blocks only. */
  startTime?: string;
  endTime?: string;
  guests: number;
  notes: string;
  status: ReservationStatus;
  staffNote?: string;
  userId: string;
  residentName: string;
  unit: string;
  createdAt: string; // ISO datetime
  updatedAt: string; // ISO datetime
}

export type NewReservationInput = Pick<
  Reservation,
  'spaceId' | 'startDate' | 'endDate' | 'startTime' | 'endTime' | 'guests' | 'notes' | 'userId' | 'residentName' | 'unit'
>;

/** Result of an action that can be refused (e.g. a slot that's already taken). */
export type ActionResult<T> = { ok: true; value: T } | { ok: false; error: string };

// ---------------------------------------------------------------------------
// Moves & Deliveries
// ---------------------------------------------------------------------------

export type MoveType = 'Move In' | 'Move Out' | 'Large Delivery' | 'Contractor Load-In';

export type TimeWindow = 'morning' | 'midday' | 'afternoon';

export type MoveStatus = 'requested' | 'confirmed' | 'declined' | 'completed' | 'cancelled';

export interface MoveRequest {
  id: string;
  type: MoveType;
  date: string; // YYYY-MM-DD
  window: TimeWindow;
  company: string;
  needsElevator: boolean;
  notes: string;
  status: MoveStatus;
  staffNote?: string;
  userId: string;
  residentName: string;
  unit: string;
  createdAt: string;
  updatedAt: string;
}

export type NewMoveInput = Pick<
  MoveRequest,
  'type' | 'date' | 'window' | 'company' | 'needsElevator' | 'notes' | 'userId' | 'residentName' | 'unit'
>;

// ---------------------------------------------------------------------------
// Visitors & Vendors
// ---------------------------------------------------------------------------

export type VisitorType = 'Guest' | 'Contractor' | 'Cleaner' | 'Delivery' | 'Other';

export interface VisitorPass {
  id: string;
  visitorName: string;
  type: VisitorType;
  startDate: string; // YYYY-MM-DD
  endDate: string; // YYYY-MM-DD (same as startDate for a single day)
  /** Expected every week on the start date's weekday, from startDate to endDate. */
  recurringWeekly: boolean;
  /** Front desk may let them into the residence when the owner is out. */
  allowEntry: boolean;
  notes: string;
  status: 'active' | 'cancelled';
  /** Days (YYYY-MM-DD) → check-in time (ISO datetime), recorded by the front desk. */
  checkIns: Record<string, string>;
  userId: string;
  residentName: string;
  unit: string;
  createdAt: string;
  updatedAt: string;
}

export type VisitorPassInput = Pick<
  VisitorPass,
  'visitorName' | 'type' | 'startDate' | 'endDate' | 'recurringWeekly' | 'allowEntry' | 'notes' | 'userId' | 'residentName' | 'unit'
>;

// ---------------------------------------------------------------------------
// Meetings
// ---------------------------------------------------------------------------

export type MeetingType = 'Board Meeting' | 'Town Hall' | 'Annual Meeting' | 'Committee';

export interface Meeting {
  id: string;
  title: string;
  type: MeetingType;
  startsAt: string; // ISO datetime
  endsAt?: string; // ISO datetime
  location: string;
  agenda: string; // markdown
  recap?: string; // markdown, past meetings
}

// ---------------------------------------------------------------------------
// Polls & Surveys
// ---------------------------------------------------------------------------

export interface PollChoice {
  id: string;
  label: string;
}

export interface Poll {
  id: string;
  question: string;
  description: string;
  choices: PollChoice[]; // 2 to 6
  closesAt: string; // ISO datetime
  /** If false, owners see results only after the poll closes. Board and staff always see them. */
  showResultsBeforeClose: boolean;
  createdBy: string; // display name
  createdAt: string; // ISO datetime
}

export type PollInput = Omit<Poll, 'id' | 'createdAt'>;

/** One response per unit. Anyone in the unit can change it until the poll closes. */
export interface PollResponse {
  pollId: string;
  unit: string;
  choiceId: string;
  answeredBy: string; // display name
  respondedAt: string; // ISO datetime
}

// ---------------------------------------------------------------------------
// Renovation Requests (architectural review)
// ---------------------------------------------------------------------------

export type RenovationArea =
  | 'Flooring'
  | 'Kitchen'
  | 'Bath'
  | 'Electrical'
  | 'Plumbing'
  | 'Walls'
  | 'Windows/Doors'
  | 'Other';

export type RenovationStatus = 'submitted' | 'under_review' | 'more_info' | 'approved' | 'declined';

export interface RenovationComment {
  id: string;
  authorName: string;
  authorRole: 'owner' | 'board';
  text: string;
  createdAt: string; // ISO datetime
}

export interface RenovationRequest {
  id: string;
  scope: string; // short summary
  areas: RenovationArea[];
  contractor: string;
  startDate: string; // YYYY-MM-DD
  endDate: string; // YYYY-MM-DD
  description: string;
  status: RenovationStatus;
  comments: RenovationComment[];
  userId: string;
  residentName: string;
  unit: string;
  createdAt: string;
  updatedAt: string;
}

export type NewRenovationInput = Pick<
  RenovationRequest,
  'scope' | 'areas' | 'contractor' | 'startDate' | 'endDate' | 'description' | 'userId' | 'residentName' | 'unit'
>;
