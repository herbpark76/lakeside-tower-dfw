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
} from './types';

const dataSource = createMockDataSource();
export { dataSource };

export function useAnnouncements() {
  const [data, setData] = useState<Announcement[]>([]);
  const [loading, setLoading] = useState(true);
  useEffect(() => {
    dataSource.listAnnouncements().then((d) => {
      setData(d);
      setLoading(false);
    });
  }, []);
  return { announcements: data, loading };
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
  return { announcement: data, loading };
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
