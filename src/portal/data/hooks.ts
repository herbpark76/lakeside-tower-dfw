import { useState, useEffect, useCallback } from 'react';
import { createMockDataSource } from './mockDataSource';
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
  AnnouncementInput,
  Poll,
  PollInput,
  PollResponse,
  RenovationRequest,
  RenovationStatus,
  NewRenovationInput,
  RenovationComment,
} from './types';

const dataSource = createMockDataSource();
export { dataSource };

/** Live announcements; pass true to include scheduled and archived ones (editors). */
export function useAnnouncements(includeHidden = false) {
  const [data, setData] = useState<Announcement[]>([]);
  const [loading, setLoading] = useState(true);
  const refresh = useCallback(() => {
    dataSource.listAnnouncements({ includeHidden }).then((d) => {
      setData(d);
      setLoading(false);
    });
  }, [includeHidden]);
  useEffect(() => {
    refresh();
  }, [refresh]);
  return { announcements: data, loading, refresh };
}

export function useAnnouncement(id: string | undefined) {
  const [data, setData] = useState<Announcement | undefined>(undefined);
  const [loading, setLoading] = useState(true);
  useEffect(() => {
    if (!id) {
      setLoading(false);
      return;
    }
    dataSource.getAnnouncement(id).then((d) => {
      setData(d);
      setLoading(false);
    });
  }, [id]);
  const updateAnnouncement = useCallback(
    async (patch: Partial<AnnouncementInput>) => {
      if (!id) return undefined;
      const result = await dataSource.updateAnnouncement(id, patch);
      setData(result);
      return result;
    },
    [id],
  );
  return { announcement: data, loading, updateAnnouncement };
}

export function useEvents() {
  const [data, setData] = useState<PortalEvent[]>([]);
  const [loading, setLoading] = useState(true);
  const refresh = useCallback(() => {
    dataSource.listEvents().then((d) => {
      setData(d);
      setLoading(false);
    });
  }, []);

  useEffect(() => {
    refresh();
  }, [refresh]);

  return { events: data, loading, refresh };
}

export function useEvent(id: string | undefined) {
  const [data, setData] = useState<PortalEvent | undefined>(undefined);
  const [loading, setLoading] = useState(true);
  useEffect(() => {
    if (!id) {
      setLoading(false);
      return;
    }
    dataSource.getEvent(id).then((d) => {
      setData(d);
      setLoading(false);
    });
  }, [id]);
  return { event: data, loading };
}

export function useRsvps(eventId: string | undefined) {
  const [data, setData] = useState<Rsvp[]>([]);
  const [loading, setLoading] = useState(true);
  const refresh = useCallback(() => {
    if (!eventId) {
      setLoading(false);
      return;
    }
    dataSource.listRsvps(eventId).then((d) => {
      setData(d);
      setLoading(false);
    });
  }, [eventId]);

  useEffect(() => {
    refresh();
  }, [refresh]);

  const submitRsvp = useCallback(
    async (rsvp: Rsvp): Promise<Rsvp> => {
      const result = await dataSource.setRsvp(rsvp.eventId, rsvp);
      refresh();
      return result;
    },
    [refresh],
  );

  return { rsvps: data, loading, submitRsvp };
}

export function useAmenityStatus() {
  const [data, setData] = useState<AmenityStatus[]>([]);
  const [loading, setLoading] = useState(true);
  const refresh = useCallback(() => {
    dataSource.listAmenityStatus().then((d) => {
      setData(d);
      setLoading(false);
    });
  }, []);

  useEffect(() => {
    refresh();
  }, [refresh]);

  const updateAmenity = useCallback(
    async (id: string, patch: AmenityStatusPatch) => {
      const result = await dataSource.updateAmenityStatus(id, patch);
      refresh();
      return result;
    },
    [refresh],
  );

  return { amenities: data, loading, updateAmenity };
}

export function useProjects() {
  const [data, setData] = useState<Project[]>([]);
  const [loading, setLoading] = useState(true);
  useEffect(() => {
    dataSource.listProjects().then((d) => {
      setData(d);
      setLoading(false);
    });
  }, []);
  return { projects: data, loading };
}

export function useDocuments() {
  const [data, setData] = useState<PortalDocument[]>([]);
  const [loading, setLoading] = useState(true);
  useEffect(() => {
    dataSource.listDocuments().then((d) => {
      setData(d);
      setLoading(false);
    });
  }, []);
  return { documents: data, loading };
}

export function useDirectory() {
  const [data, setData] = useState<DirectoryEntry[]>([]);
  const [loading, setLoading] = useState(true);
  useEffect(() => {
    dataSource.listDirectory().then((d) => {
      setData(d);
      setLoading(false);
    });
  }, []);
  return { directory: data, loading };
}


export function useIssues() {
  const [data, setData] = useState<IssueReport[]>([]);
  const [loading, setLoading] = useState(true);
  const refresh = useCallback(() => {
    dataSource.listIssues().then((d) => {
      setData(d);
      setLoading(false);
    });
  }, []);

  useEffect(() => {
    refresh();
  }, [refresh]);

  const createIssue = useCallback(
    async (input: NewIssueInput) => {
      const result = await dataSource.createIssue(input);
      refresh();
      return result;
    },
    [refresh],
  );

  const updateIssueStatus = useCallback(
    async (id: string, status: IssueStatus) => {
      const result = await dataSource.updateIssueStatus(id, status);
      refresh();
      return result;
    },
    [refresh],
  );

  return { issues: data, loading, createIssue, updateIssueStatus };
}

export function usePreferences(userId: string | undefined) {
  const [data, setData] = useState<MemberPreferences | undefined>(undefined);
  const [loading, setLoading] = useState(true);
  useEffect(() => {
    if (!userId) {
      setLoading(false);
      return;
    }
    dataSource.getPreferences(userId).then((d) => {
      setData(d);
      setLoading(false);
    });
  }, [userId]);

  const savePreferences = useCallback(
    async (prefs: MemberPreferences) => {
      if (!userId) return prefs;
      const saved = await dataSource.savePreferences(userId, prefs);
      setData(saved);
      return saved;
    },
    [userId],
  );

  return { preferences: data, loading, savePreferences };
}

/** Load a list from the data source, with a refresh function. */
function useList<T>(load: () => Promise<T[]>) {
  const [data, setData] = useState<T[]>([]);
  const [loading, setLoading] = useState(true);
  const refresh = useCallback(() => {
    load().then((d) => {
      setData(d);
      setLoading(false);
    });
  }, [load]);
  useEffect(() => {
    refresh();
  }, [refresh]);
  return { data, loading, refresh };
}

const loadSpaces = () => dataSource.listSpaces();
const loadReservations = () => dataSource.listReservations();
const loadMoves = () => dataSource.listMoves();
const loadVisitors = () => dataSource.listVisitors();
const loadMeetings = () => dataSource.listMeetings();

export function useSpaces() {
  const { data, loading } = useList<BookableSpace>(loadSpaces);
  return { spaces: data, loading };
}

export function useReservations() {
  const { data, loading, refresh } = useList<Reservation>(loadReservations);
  const createReservation = useCallback(
    async (input: NewReservationInput) => {
      const result = await dataSource.createReservation(input);
      refresh();
      return result;
    },
    [refresh],
  );
  const updateReservationStatus = useCallback(
    async (id: string, status: ReservationStatus, staffNote?: string) => {
      const result = await dataSource.updateReservationStatus(id, status, staffNote);
      refresh();
      return result;
    },
    [refresh],
  );
  return { reservations: data, loading, createReservation, updateReservationStatus };
}

export function useMoves() {
  const { data, loading, refresh } = useList<MoveRequest>(loadMoves);
  const createMove = useCallback(
    async (input: NewMoveInput) => {
      const result = await dataSource.createMove(input);
      refresh();
      return result;
    },
    [refresh],
  );
  const updateMoveStatus = useCallback(
    async (id: string, status: MoveStatus, staffNote?: string) => {
      const result = await dataSource.updateMoveStatus(id, status, staffNote);
      refresh();
      return result;
    },
    [refresh],
  );
  return { moves: data, loading, createMove, updateMoveStatus };
}

export function useVisitors() {
  const { data, loading, refresh } = useList<VisitorPass>(loadVisitors);
  const saveVisitor = useCallback(
    async (input: VisitorPassInput, id?: string) => {
      const result = await dataSource.saveVisitor(input, id);
      refresh();
      return result;
    },
    [refresh],
  );
  const cancelVisitor = useCallback(
    async (id: string) => {
      await dataSource.cancelVisitor(id);
      refresh();
    },
    [refresh],
  );
  const checkInVisitor = useCallback(
    async (id: string, day: string) => {
      await dataSource.checkInVisitor(id, day);
      refresh();
    },
    [refresh],
  );
  return { visitors: data, loading, saveVisitor, cancelVisitor, checkInVisitor };
}

export function useMeetings() {
  const { data, loading, refresh } = useList<Meeting>(loadMeetings);
  const createMeeting = useCallback(
    async (meeting: Omit<Meeting, 'id'>) => {
      const result = await dataSource.createMeeting(meeting);
      refresh();
      return result;
    },
    [refresh],
  );
  return { meetings: data, loading, createMeeting };
}

export function useMeeting(id: string | undefined) {
  const [data, setData] = useState<Meeting | undefined>(undefined);
  const [loading, setLoading] = useState(true);
  useEffect(() => {
    if (!id) {
      setLoading(false);
      return;
    }
    dataSource.getMeeting(id).then((d) => {
      setData(d);
      setLoading(false);
    });
  }, [id]);
  const updateMeeting = useCallback(
    async (patch: Partial<Omit<Meeting, 'id'>>) => {
      if (!id) return undefined;
      const result = await dataSource.updateMeeting(id, patch);
      setData(result);
      return result;
    },
    [id],
  );
  return { meeting: data, loading, updateMeeting };
}

const loadPolls = () => dataSource.listPolls();
const loadRenovations = () => dataSource.listRenovations();

export function usePolls() {
  const { data, loading, refresh } = useList<Poll>(loadPolls);
  const createPoll = useCallback(
    async (input: PollInput) => {
      const result = await dataSource.createPoll(input);
      refresh();
      return result;
    },
    [refresh],
  );
  return { polls: data, loading, createPoll };
}

/** One poll and all of its responses (one per unit). */
export function usePoll(id: string | undefined) {
  const [poll, setPoll] = useState<Poll | undefined>(undefined);
  const [responses, setResponses] = useState<PollResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const refresh = useCallback(() => {
    if (!id) {
      setLoading(false);
      return;
    }
    Promise.all([dataSource.getPoll(id), dataSource.listPollResponses(id)]).then(([p, r]) => {
      setPoll(p);
      setResponses(r);
      setLoading(false);
    });
  }, [id]);
  useEffect(() => {
    refresh();
  }, [refresh]);
  const submitResponse = useCallback(
    async (unit: string, choiceId: string, answeredBy: string) => {
      if (!id) return { ok: false as const, error: 'That poll no longer exists.' };
      const result = await dataSource.submitPollResponse(id, unit, choiceId, answeredBy);
      refresh();
      return result;
    },
    [id, refresh],
  );
  return { poll, responses, loading, submitResponse };
}

export function useRenovations() {
  const { data, loading, refresh } = useList<RenovationRequest>(loadRenovations);
  const createRenovation = useCallback(
    async (input: NewRenovationInput) => {
      const result = await dataSource.createRenovation(input);
      refresh();
      return result;
    },
    [refresh],
  );
  const updateRenovationStatus = useCallback(
    async (id: string, status: RenovationStatus) => {
      await dataSource.updateRenovationStatus(id, status);
      refresh();
    },
    [refresh],
  );
  const addComment = useCallback(
    async (id: string, comment: Omit<RenovationComment, 'id' | 'createdAt'>) => {
      await dataSource.addRenovationComment(id, comment);
      refresh();
    },
    [refresh],
  );
  return { renovations: data, loading, createRenovation, updateRenovationStatus, addComment };
}

/** Responses for several polls at once, keyed by poll id (for lists and the dashboard). */
export function usePollResponsesFor(pollIds: string[]) {
  const [data, setData] = useState<Record<string, PollResponse[]>>({});
  const key = pollIds.join(',');
  useEffect(() => {
    const ids = key ? key.split(',') : [];
    Promise.all(ids.map((id) => dataSource.listPollResponses(id))).then((lists) => {
      const next: Record<string, PollResponse[]> = {};
      ids.forEach((id, i) => {
        next[id] = lists[i];
      });
      setData(next);
    });
  }, [key]);
  return data;
}
