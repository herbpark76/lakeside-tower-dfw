import type { PortalDataSource } from './dataSource';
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
  Reservation,
  ReservationStatus,
  NewReservationInput,
  MoveRequest,
  MoveStatus,
  NewMoveInput,
  VisitorPass,
  VisitorPassInput,
  Meeting,
  AnnouncementInput,
  Poll,
  PollInput,
  PollResponse,
  RenovationRequest,
  RenovationStatus,
  NewRenovationInput,
  RenovationComment,
} from './types';
import { mockAnnouncements } from '../mock/announcements';
import { mockEvents } from '../mock/events';
import { mockDocuments } from '../mock/documents';
import { mockDirectory } from '../mock/directory';
import { mockRsvps } from '../mock/rsvps';
import { mockAmenityStatus } from '../mock/amenities';
import { mockProjects } from '../mock/projects';
import { mockIssues } from '../mock/issues';
import { DEFAULT_PREFERENCES } from '../mock/preferences';
import { dayKey, parseInstant } from '../lib/dates';
import { mockSpaces } from '../mock/spaces';
import { mockReservations } from '../mock/reservations';
import { mockMoves } from '../mock/moves';
import { mockVisitors } from '../mock/visitors';
import { mockMeetings } from '../mock/meetings';
import { mockPolls, mockPollResponses } from '../mock/polls';
import { mockRenovations } from '../mock/renovations';
import { isAnnouncementLive } from '../utils/announcementRules';
import {
  checkReservationRules,
  formatDay,
  holdsElevator,
  reservationsOverlap,
  todayKey,
  TIME_WINDOWS,
} from '../utils/serviceRules';

const RSVP_STORAGE_KEY = 'lakeside_portal_demo_rsvps';
const EVENT_STORAGE_KEY = 'lakeside_portal_demo_events';
const AMENITY_STORAGE_KEY = 'lakeside_portal_demo_amenities';
const ISSUE_STORAGE_KEY = 'lakeside_portal_demo_issues';
const PREFERENCES_STORAGE_KEY = 'lakeside_portal_demo_preferences';
const RESERVATION_STORAGE_KEY = 'lakeside_portal_demo_reservations';
const MOVE_STORAGE_KEY = 'lakeside_portal_demo_moves';
const VISITOR_STORAGE_KEY = 'lakeside_portal_demo_visitors';
const MEETING_STORAGE_KEY = 'lakeside_portal_demo_meetings';
const ANNOUNCEMENT_STORAGE_KEY = 'lakeside_portal_demo_announcements';
const POLL_STORAGE_KEY = 'lakeside_portal_demo_polls';
const POLL_RESPONSE_STORAGE_KEY = 'lakeside_portal_demo_poll_responses';
const RENOVATION_STORAGE_KEY = 'lakeside_portal_demo_renovations';

function readStored<T>(key: string): T | null {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return null;
    return JSON.parse(raw) as T;
  } catch {
    return null;
  }
}

function writeStored(key: string, data: unknown): void {
  try {
    localStorage.setItem(key, JSON.stringify(data));
  } catch {
    // localStorage may be unavailable; ignore.
  }
}

// --- RSVP storage ---
type StoredRsvps = Record<string, Rsvp[]>;

function readStoredRsvps(): StoredRsvps {
  return readStored<StoredRsvps>(RSVP_STORAGE_KEY) ?? {};
}

function getMergedRsvps(): Rsvp[] {
  const stored = readStoredRsvps();
  const storedList = Object.values(stored).flat();
  const merged: Rsvp[] = [...mockRsvps];
  for (const sr of storedList) {
    const idx = merged.findIndex(
      (m) => m.eventId === sr.eventId && m.userId === sr.userId,
    );
    if (idx >= 0) merged[idx] = sr;
    else merged.push(sr);
  }
  return merged;
}

// --- Event storage (staff-created/edited events overlay) ---
type StoredEvents = {
  created: Record<string, PortalEvent>;
  patches: Record<string, Partial<PortalEvent>>;
  cancelled: string[];
};

function readStoredEvents(): StoredEvents {
  return (
    readStored<StoredEvents>(EVENT_STORAGE_KEY) ?? {
      created: {},
      patches: {},
      cancelled: [],
    }
  );
}

function writeStoredEvents(data: StoredEvents): void {
  writeStored(EVENT_STORAGE_KEY, data);
}

function getMergedEvents(): PortalEvent[] {
  const stored = readStoredEvents();
  const result: PortalEvent[] = [...mockEvents];

  // Apply patches
  for (const [id, patch] of Object.entries(stored.patches)) {
    const idx = result.findIndex((e) => e.id === id);
    if (idx >= 0) {
      result[idx] = { ...result[idx], ...patch };
    }
  }

  // Add created events
  for (const evt of Object.values(stored.created)) {
    const idx = result.findIndex((e) => e.id === evt.id);
    if (idx >= 0) {
      result[idx] = evt;
    } else {
      result.push(evt);
    }
  }

  // Apply cancellations last so they cover staff-created events too
  for (const id of stored.cancelled) {
    const idx = result.findIndex((e) => e.id === id);
    if (idx >= 0) {
      result[idx] = { ...result[idx], status: 'cancelled' as const };
    }
  }

  return result;
}

// --- Amenity status storage (staff edits overlay the sample data) ---
type StoredAmenities = Record<string, Partial<AmenityStatus>>;

function getMergedAmenities(): AmenityStatus[] {
  const patches = readStored<StoredAmenities>(AMENITY_STORAGE_KEY) ?? {};
  return mockAmenityStatus.map((a) => {
    const merged = patches[a.id] ? { ...a, ...patches[a.id] } : a;
    // '' means staff cleared the field.
    return {
      ...merged,
      message: merged.message || undefined,
      until: merged.until || undefined,
    };
  });
}

// --- Issue report storage (new reports + staff status changes) ---
type StoredIssues = {
  created: IssueReport[];
  statusChanges: Record<string, { status: IssueStatus; updatedAt: string }>;
};

function readStoredIssues(): StoredIssues {
  return (
    readStored<StoredIssues>(ISSUE_STORAGE_KEY) ?? {
      created: [],
      statusChanges: {},
    }
  );
}

function getMergedIssues(): IssueReport[] {
  const stored = readStoredIssues();
  return [...mockIssues, ...stored.created]
    .map((i) =>
      stored.statusChanges[i.id] ? { ...i, ...stored.statusChanges[i.id] } : i,
    )
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

// --- Member preferences storage (keyed by user id) ---
type StoredPreferences = Record<string, MemberPreferences>;

function clonePreferences(p: MemberPreferences): MemberPreferences {
  return JSON.parse(JSON.stringify(p)) as MemberPreferences;
}

function readPreferences(userId: string): MemberPreferences {
  const stored = readStored<StoredPreferences>(PREFERENCES_STORAGE_KEY) ?? {};
  const saved = stored[userId];
  const defaults = clonePreferences(DEFAULT_PREFERENCES);
  if (!saved) return defaults;
  // Merge over the defaults so a topic added later still has a value.
  return {
    ...defaults,
    ...saved,
    notifications: { ...defaults.notifications, ...saved.notifications },
    directory: { ...defaults.directory, ...saved.directory },
  };
}

/** Apply an owner's directory-listing preferences to their own entry. */
function applyListingPreferences(entry: DirectoryEntry): DirectoryEntry {
  if (!entry.userId) return entry;
  const { directory } = readPreferences(entry.userId);
  return {
    ...entry,
    showInDirectory: entry.showInDirectory && directory.listed,
    email: directory.shareEmail ? entry.email : undefined,
    phone: directory.sharePhone ? entry.phone : undefined,
  };
}

// --- Generic overlay storage: new items + edits to sample items ---
// Used by reservations, moves, visitors and meetings. The sample data stays
// in code; localStorage holds only what changed in this browser.
type Overlay<T> = { created: T[]; patches: Record<string, Partial<T>> };

function readOverlay<T>(key: string): Overlay<T> {
  return readStored<Overlay<T>>(key) ?? { created: [], patches: {} };
}

function mergeOverlay<T extends { id: string }>(seed: T[], key: string): T[] {
  const stored = readOverlay<T>(key);
  return [...seed, ...stored.created].map((item) =>
    stored.patches[item.id] ? { ...item, ...stored.patches[item.id] } : item,
  );
}

function addToOverlay<T>(key: string, item: T): void {
  const stored = readOverlay<T>(key);
  stored.created.push(item);
  writeStored(key, stored);
}

function patchOverlay<T>(key: string, id: string, patch: Partial<T>): void {
  const stored = readOverlay<T>(key);
  stored.patches[id] = { ...stored.patches[id], ...patch };
  writeStored(key, stored);
}

const nowISO = () => new Date().toISOString();

function getReservations(): Reservation[] {
  return mergeOverlay(mockReservations, RESERVATION_STORAGE_KEY);
}

function getMoves(): MoveRequest[] {
  return mergeOverlay(mockMoves, MOVE_STORAGE_KEY);
}

function getVisitors(): VisitorPass[] {
  return mergeOverlay(mockVisitors, VISITOR_STORAGE_KEY);
}

function getMeetings(): Meeting[] {
  return mergeOverlay(mockMeetings, MEETING_STORAGE_KEY);
}

function getAnnouncements(): Announcement[] {
  return mergeOverlay(mockAnnouncements, ANNOUNCEMENT_STORAGE_KEY);
}

function getPolls(): Poll[] {
  return mergeOverlay(mockPolls, POLL_STORAGE_KEY);
}

/** Stored answers, keyed "pollId|unit", replace the sample ones for that unit. */
type StoredPollResponses = Record<string, PollResponse>;

function getPollResponses(): PollResponse[] {
  const stored = readStored<StoredPollResponses>(POLL_RESPONSE_STORAGE_KEY) ?? {};
  const byKey = new Map<string, PollResponse>();
  for (const r of mockPollResponses) byKey.set(`${r.pollId}|${r.unit}`, r);
  for (const [k, r] of Object.entries(stored)) byKey.set(k, r);
  return [...byKey.values()];
}

function getRenovations(): RenovationRequest[] {
  return mergeOverlay(mockRenovations, RENOVATION_STORAGE_KEY);
}

function genId(prefix: string): string {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
}

// Board members are listed by office (President first), then by unit.
const BOARD_ORDER = ['president', 'vice president', 'treasurer', 'secretary'];

function boardRank(title: string | undefined): number {
  const t = (title ?? '').toLowerCase().replace(/^board\s+/, '');
  const idx = BOARD_ORDER.indexOf(t);
  return idx >= 0 ? idx : BOARD_ORDER.length;
}

export function createMockDataSource(): PortalDataSource {
  return {
    async listAnnouncements(opts?: { includeHidden?: boolean }): Promise<Announcement[]> {
      const now = Date.now();
      return getAnnouncements()
        .filter((a) => opts?.includeHidden || isAnnouncementLive(a, now))
        .sort((a, b) => {
          if (a.pinned !== b.pinned) return a.pinned ? -1 : 1;
          return b.publishedAt.localeCompare(a.publishedAt);
        });
    },

    async getAnnouncement(id: string): Promise<Announcement | undefined> {
      return getAnnouncements().find((a) => a.id === id);
    },

    async createAnnouncement(input: AnnouncementInput): Promise<Announcement> {
      const created: Announcement = { ...input, id: genId('ann') };
      addToOverlay(ANNOUNCEMENT_STORAGE_KEY, created);
      return created;
    },

    async updateAnnouncement(
      id: string,
      patch: Partial<AnnouncementInput>,
    ): Promise<Announcement | undefined> {
      const current = getAnnouncements().find((a) => a.id === id);
      if (!current) return undefined;
      patchOverlay<Announcement>(ANNOUNCEMENT_STORAGE_KEY, id, patch);
      return { ...current, ...patch };
    },

    async listEvents(): Promise<PortalEvent[]> {
      return getMergedEvents().sort((a, b) =>
        a.startsAt.localeCompare(b.startsAt),
      );
    },

    async getEvent(id: string): Promise<PortalEvent | undefined> {
      return getMergedEvents().find((e) => e.id === id);
    },

    async createEvent(event: PortalEvent): Promise<PortalEvent> {
      const stored = readStoredEvents();
      const id = event.id || genId('evt');
      const created = { ...event, id };
      stored.created[id] = created;
      writeStoredEvents(stored);
      return created;
    },

    async updateEvent(
      id: string,
      patch: Partial<PortalEvent>,
    ): Promise<PortalEvent | undefined> {
      const stored = readStoredEvents();
      const events = getMergedEvents();
      const existing = events.find((e) => e.id === id);
      if (!existing) return undefined;

      if (stored.created[id]) {
        // Staff-created event: update directly
        stored.created[id] = { ...stored.created[id], ...patch };
      } else {
        // Sample event: store a patch
        stored.patches[id] = { ...stored.patches[id], ...patch };
      }
      writeStoredEvents(stored);
      return { ...existing, ...patch };
    },

    async cancelEvent(id: string): Promise<void> {
      const stored = readStoredEvents();
      if (!stored.cancelled.includes(id)) {
        stored.cancelled.push(id);
      }
      writeStoredEvents(stored);
    },

    async duplicateEvent(id: string): Promise<PortalEvent | undefined> {
      const events = getMergedEvents();
      const original = events.find((e) => e.id === id);
      if (!original) return undefined;

      const newId = genId('evt');
      const copy: PortalEvent = {
        ...original,
        id: newId,
        title: `${original.title} (Copy)`,
        startsAt: '',
        endsAt: undefined,
      };
      const stored = readStoredEvents();
      stored.created[newId] = copy;
      writeStoredEvents(stored);
      return copy;
    },

    async listRsvps(eventId: string): Promise<Rsvp[]> {
      return getMergedRsvps().filter((r) => r.eventId === eventId);
    },

    async setRsvp(eventId: string, rsvp: Rsvp): Promise<Rsvp> {
      // Enforce deadline
      const events = getMergedEvents();
      const event = events.find((e) => e.id === eventId);
      const now = new Date().toISOString();
      const finalRsvp: Rsvp = { ...rsvp, respondedAt: now };

      if (event?.rsvpDeadline) {
        const deadline = parseInstant(event.rsvpDeadline);
        if (new Date(now) > deadline) {
          // RSVPs are closed — return the RSVP unchanged but don't store
          return finalRsvp;
        }
      }

      // Enforce capacity for "going" status
      if (event?.capacity && event.capacity > 0 && finalRsvp.status === 'going') {
        const allRsvps = getMergedRsvps().filter(
          (r) =>
            r.eventId === eventId &&
            r.userId !== finalRsvp.userId &&
            r.status === 'going',
        );
        const currentGoing = allRsvps.reduce(
          (sum, r) => sum + 1 + r.guests,
          0,
        );
        const newTotal = currentGoing + 1 + finalRsvp.guests;
        if (newTotal > event.capacity) {
          finalRsvp.status = 'waitlist';
        }
      }

      const stored = readStoredRsvps();
      if (!stored[eventId]) stored[eventId] = [];
      const idx = stored[eventId].findIndex(
        (r) => r.userId === finalRsvp.userId,
      );
      if (idx >= 0) stored[eventId][idx] = finalRsvp;
      else stored[eventId].push(finalRsvp);
      writeStored(RSVP_STORAGE_KEY, stored);

      return finalRsvp;
    },

    async listAmenityStatus(): Promise<AmenityStatus[]> {
      return getMergedAmenities();
    },

    async updateAmenityStatus(
      id: string,
      patch: AmenityStatusPatch,
    ): Promise<AmenityStatus | undefined> {
      if (!mockAmenityStatus.some((a) => a.id === id)) return undefined;
      const patches = readStored<StoredAmenities>(AMENITY_STORAGE_KEY) ?? {};
      // An empty message/until is kept as '' so it overrides the sample value.
      patches[id] = {
        ...patches[id],
        ...patch,
        updatedAt: dayKey(new Date().toISOString()),
      };
      writeStored(AMENITY_STORAGE_KEY, patches);
      return getMergedAmenities().find((a) => a.id === id);
    },

    async listProjects(): Promise<Project[]> {
      return [...mockProjects];
    },

    async listDocuments(): Promise<PortalDocument[]> {
      return [...mockDocuments].sort((a, b) =>
        b.date.localeCompare(a.date),
      );
    },

    async listDirectory(): Promise<DirectoryEntry[]> {
      const sorted = [...mockDirectory].sort((a, b) => {
        if (a.isStaff && !b.isStaff) return -1;
        if (!a.isStaff && b.isStaff) return 1;
        if (a.isBoard && !b.isBoard) return -1;
        if (!a.isBoard && b.isBoard) return 1;
        if (a.isBoard && b.isBoard) {
          const byRole = boardRank(a.boardTitle) - boardRank(b.boardTitle);
          if (byRole !== 0) return byRole;
        }
        return a.unit.localeCompare(b.unit, undefined, { numeric: true });
      });
      return sorted
        .map(applyListingPreferences)
        .filter((d) => d.showInDirectory);
    },

    async listIssues(): Promise<IssueReport[]> {
      return getMergedIssues();
    },

    async createIssue(input: NewIssueInput): Promise<IssueReport> {
      const now = new Date().toISOString();
      const report: IssueReport = {
        ...input,
        id: genId('issue'),
        status: 'submitted',
        createdAt: now,
        updatedAt: now,
      };
      const stored = readStoredIssues();
      stored.created.push(report);
      writeStored(ISSUE_STORAGE_KEY, stored);
      return report;
    },

    async updateIssueStatus(
      id: string,
      status: IssueStatus,
    ): Promise<IssueReport | undefined> {
      if (!getMergedIssues().some((i) => i.id === id)) return undefined;
      const stored = readStoredIssues();
      stored.statusChanges[id] = { status, updatedAt: new Date().toISOString() };
      writeStored(ISSUE_STORAGE_KEY, stored);
      return getMergedIssues().find((i) => i.id === id);
    },

    async getPreferences(userId: string): Promise<MemberPreferences> {
      return readPreferences(userId);
    },

    async savePreferences(
      userId: string,
      prefs: MemberPreferences,
    ): Promise<MemberPreferences> {
      const stored = readStored<StoredPreferences>(PREFERENCES_STORAGE_KEY) ?? {};
      const saved: MemberPreferences = {
        ...clonePreferences(prefs),
        // Urgent building alerts by email can't be turned off.
        notifications: {
          ...prefs.notifications,
          urgent: { ...prefs.notifications.urgent, email: true },
        },
        savedAt: new Date().toISOString(),
      };
      stored[userId] = saved;
      writeStored(PREFERENCES_STORAGE_KEY, stored);
      return saved;
    },

    // --- Amenity reservations ---

    async listSpaces() {
      return [...mockSpaces];
    },

    async listReservations(): Promise<Reservation[]> {
      return getReservations().sort((a, b) =>
        (a.startDate + (a.startTime ?? '')).localeCompare(b.startDate + (b.startTime ?? '')),
      );
    },

    async createReservation(input: NewReservationInput): Promise<ActionResult<Reservation>> {
      const space = mockSpaces.find((s) => s.id === input.spaceId);
      if (!space) return { ok: false, error: 'Please choose a space.' };
      const ruleError = checkReservationRules(space, input);
      if (ruleError) return { ok: false, error: ruleError };
      const now = nowISO();
      const reservation: Reservation = {
        ...input,
        id: genId('resv'),
        status: 'requested',
        createdAt: now,
        updatedAt: now,
      };
      const clash = getReservations().find(
        (r) => r.status === 'approved' && reservationsOverlap(r, reservation),
      );
      if (clash) {
        return {
          ok: false,
          error: `Sorry, the ${space.name} is already booked then. Check the week view for open times.`,
        };
      }
      addToOverlay(RESERVATION_STORAGE_KEY, reservation);
      return { ok: true, value: reservation };
    },

    async updateReservationStatus(
      id: string,
      status: ReservationStatus,
      staffNote?: string,
    ): Promise<ActionResult<Reservation>> {
      const all = getReservations();
      const current = all.find((r) => r.id === id);
      if (!current) return { ok: false, error: 'That reservation no longer exists.' };
      if (status === 'approved') {
        const clash = all.find(
          (r) => r.id !== id && r.status === 'approved' && reservationsOverlap(r, current),
        );
        if (clash) {
          return {
            ok: false,
            error: `Can't approve: it overlaps an approved reservation for ${clash.unit}. Decline it with a note instead.`,
          };
        }
      }
      const patch: Partial<Reservation> = { status, updatedAt: nowISO() };
      if (staffNote !== undefined) patch.staffNote = staffNote;
      patchOverlay(RESERVATION_STORAGE_KEY, id, patch);
      return { ok: true, value: { ...current, ...patch } };
    },

    // --- Moves & deliveries ---

    async listMoves(): Promise<MoveRequest[]> {
      const order = TIME_WINDOWS.map((w) => w.id);
      return getMoves().sort(
        (a, b) => a.date.localeCompare(b.date) || order.indexOf(a.window) - order.indexOf(b.window),
      );
    },

    async createMove(input: NewMoveInput): Promise<ActionResult<MoveRequest>> {
      if (!input.date) return { ok: false, error: 'Please choose a date.' };
      if (input.date < todayKey()) return { ok: false, error: 'Please choose a date that hasn’t passed.' };
      if (!input.company.trim()) return { ok: false, error: 'Please enter the company name.' };
      if (input.needsElevator) {
        const taken = getMoves().find(
          (m) => holdsElevator(m) && m.date === input.date && m.window === input.window,
        );
        if (taken) {
          const w = TIME_WINDOWS.find((t) => t.id === input.window);
          return {
            ok: false,
            error: `The service elevator is already booked on ${formatDay(input.date)} in the ${w?.label.toLowerCase()}. Please pick another window or day.`,
          };
        }
      }
      const now = nowISO();
      const move: MoveRequest = { ...input, id: genId('move'), status: 'requested', createdAt: now, updatedAt: now };
      addToOverlay(MOVE_STORAGE_KEY, move);
      return { ok: true, value: move };
    },

    async updateMoveStatus(
      id: string,
      status: MoveStatus,
      staffNote?: string,
    ): Promise<ActionResult<MoveRequest>> {
      const current = getMoves().find((m) => m.id === id);
      if (!current) return { ok: false, error: 'That request no longer exists.' };
      const patch: Partial<MoveRequest> = { status, updatedAt: nowISO() };
      if (staffNote !== undefined) patch.staffNote = staffNote;
      patchOverlay(MOVE_STORAGE_KEY, id, patch);
      return { ok: true, value: { ...current, ...patch } };
    },

    // --- Visitors & vendors ---

    async listVisitors(): Promise<VisitorPass[]> {
      return getVisitors().sort((a, b) => a.startDate.localeCompare(b.startDate));
    },

    async saveVisitor(input: VisitorPassInput, id?: string): Promise<ActionResult<VisitorPass>> {
      if (!input.visitorName.trim()) return { ok: false, error: 'Please enter the visitor’s name.' };
      if (!input.startDate) return { ok: false, error: 'Please choose a date.' };
      const endDate = input.endDate || input.startDate;
      if (endDate < input.startDate) {
        return { ok: false, error: 'The last day needs to be on or after the first day.' };
      }
      const clean = { ...input, visitorName: input.visitorName.trim(), endDate };
      if (id) {
        const current = getVisitors().find((v) => v.id === id);
        if (!current) return { ok: false, error: 'That visitor no longer exists.' };
        const patch: Partial<VisitorPass> = { ...clean, updatedAt: nowISO() };
        patchOverlay(VISITOR_STORAGE_KEY, id, patch);
        return { ok: true, value: { ...current, ...patch } };
      }
      if (endDate < todayKey()) return { ok: false, error: 'Please choose dates that haven’t passed.' };
      const now = nowISO();
      const pass: VisitorPass = { ...clean, id: genId('vis'), status: 'active', checkIns: {}, createdAt: now, updatedAt: now };
      addToOverlay(VISITOR_STORAGE_KEY, pass);
      return { ok: true, value: pass };
    },

    async cancelVisitor(id: string): Promise<void> {
      patchOverlay<VisitorPass>(VISITOR_STORAGE_KEY, id, { status: 'cancelled', updatedAt: nowISO() });
    },

    async checkInVisitor(id: string, day: string): Promise<VisitorPass | undefined> {
      const current = getVisitors().find((v) => v.id === id);
      if (!current) return undefined;
      const checkIns = { ...current.checkIns, [day]: nowISO() };
      patchOverlay<VisitorPass>(VISITOR_STORAGE_KEY, id, { checkIns });
      return { ...current, checkIns };
    },

    // --- Meetings ---

    async listMeetings(): Promise<Meeting[]> {
      return getMeetings().sort((a, b) => b.startsAt.localeCompare(a.startsAt));
    },

    async getMeeting(id: string): Promise<Meeting | undefined> {
      return getMeetings().find((m) => m.id === id);
    },

    async createMeeting(meeting: Omit<Meeting, 'id'>): Promise<Meeting> {
      const created: Meeting = { ...meeting, id: genId('meeting') };
      addToOverlay(MEETING_STORAGE_KEY, created);
      return created;
    },

    async updateMeeting(id: string, patch: Partial<Omit<Meeting, 'id'>>): Promise<Meeting | undefined> {
      const current = getMeetings().find((m) => m.id === id);
      if (!current) return undefined;
      patchOverlay<Meeting>(MEETING_STORAGE_KEY, id, patch);
      return { ...current, ...patch };
    },

    // --- Polls ---

    async listPolls(): Promise<Poll[]> {
      return getPolls().sort((a, b) => a.closesAt.localeCompare(b.closesAt));
    },

    async getPoll(id: string): Promise<Poll | undefined> {
      return getPolls().find((p) => p.id === id);
    },

    async createPoll(input: PollInput): Promise<ActionResult<Poll>> {
      const choices = input.choices
        .map((c) => ({ ...c, label: c.label.trim() }))
        .filter((c) => c.label);
      if (!input.question.trim()) return { ok: false, error: 'Please enter the question.' };
      if (choices.length < 2) return { ok: false, error: 'Please give at least two choices.' };
      if (choices.length > 6) return { ok: false, error: 'A poll can have up to six choices.' };
      if (!input.closesAt || parseInstant(input.closesAt).getTime() <= Date.now()) {
        return { ok: false, error: 'Please choose a closing date in the future.' };
      }
      const poll: Poll = {
        ...input,
        question: input.question.trim(),
        description: input.description.trim(),
        choices,
        id: genId('poll'),
        createdAt: nowISO(),
      };
      addToOverlay(POLL_STORAGE_KEY, poll);
      return { ok: true, value: poll };
    },

    async listPollResponses(pollId: string): Promise<PollResponse[]> {
      return getPollResponses().filter((r) => r.pollId === pollId);
    },

    async submitPollResponse(
      pollId: string,
      unit: string,
      choiceId: string,
      answeredBy: string,
    ): Promise<ActionResult<PollResponse>> {
      const poll = getPolls().find((p) => p.id === pollId);
      if (!poll) return { ok: false, error: 'That poll no longer exists.' };
      if (parseInstant(poll.closesAt).getTime() <= Date.now()) {
        return { ok: false, error: 'This poll has closed, so answers can no longer change.' };
      }
      if (!unit) return { ok: false, error: 'Only owners can answer polls (one answer per unit).' };
      if (!poll.choices.some((c) => c.id === choiceId)) return { ok: false, error: 'Please choose an answer.' };
      const response: PollResponse = { pollId, unit, choiceId, answeredBy, respondedAt: nowISO() };
      const stored = readStored<StoredPollResponses>(POLL_RESPONSE_STORAGE_KEY) ?? {};
      stored[`${pollId}|${unit}`] = response;
      writeStored(POLL_RESPONSE_STORAGE_KEY, stored);
      return { ok: true, value: response };
    },

    // --- Renovation requests ---

    async listRenovations(): Promise<RenovationRequest[]> {
      return getRenovations().sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    },

    async createRenovation(input: NewRenovationInput): Promise<ActionResult<RenovationRequest>> {
      if (!input.scope.trim()) return { ok: false, error: 'Please give a short summary of the work.' };
      if (input.areas.length === 0) return { ok: false, error: 'Please tick at least one area affected.' };
      if (!input.contractor.trim()) return { ok: false, error: 'Please enter the contractor’s name.' };
      if (!input.startDate || !input.endDate) return { ok: false, error: 'Please choose planned start and end dates.' };
      if (input.startDate < todayKey()) return { ok: false, error: 'The start date can’t be in the past.' };
      if (input.endDate < input.startDate) return { ok: false, error: 'The end date needs to be on or after the start date.' };
      if (!input.description.trim()) return { ok: false, error: 'Please describe the work.' };
      const now = nowISO();
      const request: RenovationRequest = {
        ...input,
        scope: input.scope.trim(),
        contractor: input.contractor.trim(),
        description: input.description.trim(),
        id: genId('reno'),
        status: 'submitted',
        comments: [],
        createdAt: now,
        updatedAt: now,
      };
      addToOverlay(RENOVATION_STORAGE_KEY, request);
      return { ok: true, value: request };
    },

    async updateRenovationStatus(id: string, status: RenovationStatus): Promise<RenovationRequest | undefined> {
      const current = getRenovations().find((r) => r.id === id);
      if (!current) return undefined;
      const patch = { status, updatedAt: nowISO() };
      patchOverlay<RenovationRequest>(RENOVATION_STORAGE_KEY, id, patch);
      return { ...current, ...patch };
    },

    async addRenovationComment(
      id: string,
      comment: Omit<RenovationComment, 'id' | 'createdAt'>,
    ): Promise<RenovationRequest | undefined> {
      const current = getRenovations().find((r) => r.id === id);
      if (!current || !comment.text.trim()) return current;
      const now = nowISO();
      const comments = [
        ...current.comments,
        { ...comment, text: comment.text.trim(), id: genId('comment'), createdAt: now },
      ];
      patchOverlay<RenovationRequest>(RENOVATION_STORAGE_KEY, id, { comments, updatedAt: now });
      return { ...current, comments, updatedAt: now };
    },
  };
}
