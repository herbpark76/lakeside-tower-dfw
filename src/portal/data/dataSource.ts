import type {
  Announcement,
  PortalEvent,
  PortalDocument,
  DirectoryEntry,
  Rsvp,
  AmenityStatus,
  Project,
  AmenityStatusPatch,
  IssueReport,
  IssueStatus,
  NewIssueInput,
  MemberPreferences,
  ActionResult,
  BookableSpace,
  Reservation,
  ReservationStatus,
  NewReservationInput,
  MoveRequest,
  MoveStatus,
  NewMoveInput,
  VisitorPass,
  VisitorPassInput,
  Meeting,
} from './types';

export interface PortalDataSource {
  listAnnouncements(): Promise<Announcement[]>;
  getAnnouncement(id: string): Promise<Announcement | undefined>;
  listEvents(): Promise<PortalEvent[]>;
  getEvent(id: string): Promise<PortalEvent | undefined>;
  createEvent(event: PortalEvent): Promise<PortalEvent>;
  updateEvent(id: string, patch: Partial<PortalEvent>): Promise<PortalEvent | undefined>;
  cancelEvent(id: string): Promise<void>;
  duplicateEvent(id: string): Promise<PortalEvent | undefined>;
  listRsvps(eventId: string): Promise<Rsvp[]>;
  setRsvp(eventId: string, rsvp: Rsvp): Promise<Rsvp>;
  listAmenityStatus(): Promise<AmenityStatus[]>;
  updateAmenityStatus(id: string, patch: AmenityStatusPatch): Promise<AmenityStatus | undefined>;
  listProjects(): Promise<Project[]>;
  listDocuments(): Promise<PortalDocument[]>;
  listDirectory(): Promise<DirectoryEntry[]>;
  /** All reports, newest first. Pages show owners only their own. */
  listIssues(): Promise<IssueReport[]>;
  createIssue(input: NewIssueInput): Promise<IssueReport>;
  updateIssueStatus(id: string, status: IssueStatus): Promise<IssueReport | undefined>;
  getPreferences(userId: string): Promise<MemberPreferences>;
  savePreferences(userId: string, prefs: MemberPreferences): Promise<MemberPreferences>;

  // Amenity reservations
  listSpaces(): Promise<BookableSpace[]>;
  listReservations(): Promise<Reservation[]>;
  /** Refused if it breaks the space's rules or overlaps an approved reservation. */
  createReservation(input: NewReservationInput): Promise<ActionResult<Reservation>>;
  /** Approving is refused if it would overlap another approved reservation. */
  updateReservationStatus(id: string, status: ReservationStatus, staffNote?: string): Promise<ActionResult<Reservation>>;

  // Moves & deliveries
  listMoves(): Promise<MoveRequest[]>;
  /** Refused if the service elevator is already held for that day and window. */
  createMove(input: NewMoveInput): Promise<ActionResult<MoveRequest>>;
  updateMoveStatus(id: string, status: MoveStatus, staffNote?: string): Promise<ActionResult<MoveRequest>>;

  // Visitors & vendors
  listVisitors(): Promise<VisitorPass[]>;
  /** Creates a pass, or updates the pass with this id. */
  saveVisitor(input: VisitorPassInput, id?: string): Promise<ActionResult<VisitorPass>>;
  cancelVisitor(id: string): Promise<void>;
  checkInVisitor(id: string, day: string): Promise<VisitorPass | undefined>;

  // Meetings
  listMeetings(): Promise<Meeting[]>;
  getMeeting(id: string): Promise<Meeting | undefined>;
  createMeeting(meeting: Omit<Meeting, 'id'>): Promise<Meeting>;
  updateMeeting(id: string, patch: Partial<Omit<Meeting, 'id'>>): Promise<Meeting | undefined>;
}
