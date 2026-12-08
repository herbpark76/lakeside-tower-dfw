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
}
