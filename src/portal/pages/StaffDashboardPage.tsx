import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Head } from 'vite-react-ssg';
import type { LucideIcon } from 'lucide-react';
import {
  ArrowRight,
  CalendarCheck,
  CalendarDays,
  Clock,
  Lock,
  Megaphone,
  Truck,
  UserCheck,
  Vote,
  Wrench,
} from 'lucide-react';
import { PortalLayout } from '../components/PortalLayout';
import { PortalPageHeader } from '../components/PortalUI';
import { useAuth } from '../auth/AuthContext';
import {
  dataSource,
  useAnnouncements,
  useEvents,
  useIssues,
  useMoves,
  usePollResponsesFor,
  usePolls,
  useReservations,
  useSpaces,
  useVisitors,
} from '../data/hooks';
import { formatDateTimeInTZ, parseInstant } from '../lib/dates';
import { formatEventDate } from '../utils/format';
import { countGoing } from '../utils/rsvpUtils';
import { isAnnouncementScheduled } from '../utils/announcementRules';
import { isPollOpen, TOTAL_UNITS } from '../utils/pollRules';
import {
  describeReservationTime,
  formatDay,
  TIME_WINDOWS,
  todayKey,
  visitorExpectedOn,
} from '../utils/serviceRules';

interface PanelItem {
  key: string;
  to: string;
  title: string;
  detail: string;
}

const TOP = 3;
const DAY_MS = 86_400_000;

function Panel({
  title,
  icon: Icon,
  count,
  countLabel,
  viewAll,
  items,
  empty,
}: {
  title: string;
  icon: LucideIcon;
  count: number;
  countLabel: string;
  viewAll: string;
  items: PanelItem[];
  empty: string;
}) {
  const headingId = `panel-${title.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`;
  return (
    <section aria-labelledby={headingId} className="flex flex-col border border-lake/10 bg-white p-5 break-words">
      <div className="flex items-start justify-between gap-3">
        <h2 id={headingId} className="serif flex items-center gap-2 text-xl leading-snug text-lake">
          <Icon size={18} strokeWidth={1.75} className="shrink-0 text-brass-on-light" aria-hidden="true" />
          {title}
        </h2>
        <span
          className={`shrink-0 rounded-full px-3 py-0.5 text-[15px] font-bold ${
            count > 0 ? 'bg-lake text-cream' : 'bg-lake/5 text-lake/50'
          }`}
          aria-label={`${count} ${countLabel}`}
        >
          {count}
        </span>
      </div>
      {items.length === 0 ? (
        <p className="mt-4 text-[14px] text-lake/55">{empty}</p>
      ) : (
        <ul className="mt-4 divide-y divide-lake/10">
          {items.slice(0, TOP).map((it) => (
            <li key={it.key}>
              <Link to={it.to} className="block py-2.5 transition hover:text-brass-on-light">
                <span className="block text-[15px] font-semibold text-lake">{it.title}</span>
                <span className="block text-[13px] text-lake/60">{it.detail}</span>
              </Link>
            </li>
          ))}
        </ul>
      )}
      <Link
        to={viewAll}
        className="mt-auto inline-flex items-center gap-1 pt-4 text-[13px] font-semibold text-brass-on-light transition hover:text-lake"
      >
        {items.length > TOP ? `View all ${items.length}` : 'Open'} <ArrowRight size={14} />
      </Link>
    </section>
  );
}

const ISSUE_LABEL = { submitted: 'Submitted', acknowledged: 'Acknowledged' } as const;

/** Only rendered for staff, so other roles never load this data. */
function Dashboard() {
  const { issues } = useIssues();
  const { reservations } = useReservations();
  const { spaces } = useSpaces();
  const { moves } = useMoves();
  const { visitors } = useVisitors();
  const { events } = useEvents();
  const { announcements } = useAnnouncements(true);
  const { polls } = usePolls();
  const [going, setGoing] = useState<Record<string, number>>({});

  const today = todayKey();
  const now = Date.now();

  const upcomingEvents = events.filter((e) => {
    const t = parseInstant(e.startsAt).getTime();
    return e.status === 'scheduled' && t >= now && t <= now + 14 * DAY_MS;
  });
  const eventKey = upcomingEvents.map((e) => e.id).join(',');
  useEffect(() => {
    const ids = eventKey ? eventKey.split(',') : [];
    Promise.all(ids.map((id) => dataSource.listRsvps(id))).then((lists) => {
      const next: Record<string, number> = {};
      ids.forEach((id, i) => {
        next[id] = countGoing(lists[i]);
      });
      setGoing(next);
    });
  }, [eventKey]);

  const closingPolls = polls.filter(
    (p) => isPollOpen(p, now) && parseInstant(p.closesAt).getTime() <= now + 7 * DAY_MS,
  );
  const pollResponses = usePollResponsesFor(closingPolls.map((p) => p.id));

  const openIssues = issues.filter((i) => i.status === 'submitted' || i.status === 'acknowledged');
  const pendingReservations = reservations.filter((r) => r.status === 'requested' && r.endDate >= today);
  const pendingMoves = moves.filter((m) => m.status === 'requested');
  const expectedToday = visitors
    .filter((p) => visitorExpectedOn(p, today))
    .sort((a, b) => Number(!!a.checkIns[today]) - Number(!!b.checkIns[today]));
  const stillExpected = expectedToday.filter((p) => !p.checkIns[today]).length;
  const scheduled = announcements
    .filter((a) => !a.archived && isAnnouncementScheduled(a, now))
    .sort((a, b) => (a.scheduledAt ?? '').localeCompare(b.scheduledAt ?? ''));
  const spaceName = (id: string) => spaces.find((s) => s.id === id)?.name ?? 'Space';
  const windowName = (w: string) => TIME_WINDOWS.find((t) => t.id === w)?.label.toLowerCase() ?? w;

  return (
    <div className="mt-8 grid gap-4 md:grid-cols-2 xl:grid-cols-3">
      <Panel
        title="Open Issue Reports"
        icon={Wrench}
        count={openIssues.length}
        countLabel="submitted or acknowledged"
        viewAll="/portal/building#report-an-issue"
        empty="No open reports."
        items={openIssues.map((i) => ({
          key: i.id,
          to: '/portal/building#report-an-issue',
          title: `${i.category}: ${i.location}`,
          detail: `${ISSUE_LABEL[i.status as keyof typeof ISSUE_LABEL]} · ${i.reporterUnit} · ${formatEventDate(i.createdAt)}`,
        }))}
      />
      <Panel
        title="Reservations to Approve"
        icon={CalendarCheck}
        count={pendingReservations.length}
        countLabel="awaiting approval"
        viewAll="/portal/services/reservations#awaiting-approval"
        empty="No reservations waiting."
        items={pendingReservations.map((r) => ({
          key: r.id,
          to: '/portal/services/reservations#awaiting-approval',
          title: `${spaceName(r.spaceId)}, ${describeReservationTime(r)}`,
          detail: `${r.unit} · ${r.guests} guest${r.guests === 1 ? '' : 's'}`,
        }))}
      />
      <Panel
        title="Moves & Deliveries to Confirm"
        icon={Truck}
        count={pendingMoves.length}
        countLabel="awaiting confirmation"
        viewAll="/portal/services/moves#awaiting-confirmation"
        empty="No requests waiting."
        items={pendingMoves.map((m) => ({
          key: m.id,
          to: '/portal/services/moves#awaiting-confirmation',
          title: `${m.type}, ${formatDay(m.date)} ${windowName(m.window)}`,
          detail: `${m.unit} · ${m.company}${m.needsElevator ? ' · service elevator' : ''}`,
        }))}
      />
      <Panel
        title="Visitors Expected Today"
        icon={UserCheck}
        count={expectedToday.length}
        countLabel="expected today"
        viewAll="/portal/services/visitors"
        empty="No visitors expected today."
        items={expectedToday.map((p) => ({
          key: p.id,
          to: '/portal/services/visitors',
          title: p.visitorName,
          detail: `${p.type} for ${p.unit} · ${p.checkIns[today] ? 'Checked in' : 'Not yet arrived'}${p.allowEntry ? ' · may let in' : ''}`,
        }))}
      />
      <Panel
        title="Events in the Next 14 Days"
        icon={CalendarDays}
        count={upcomingEvents.length}
        countLabel="events"
        viewAll="/portal/events"
        empty="No events in the next two weeks."
        items={upcomingEvents.map((e) => ({
          key: e.id,
          to: `/portal/events/${e.id}`,
          title: e.title,
          detail: `${formatEventDate(e.startsAt)} · ${
            e.externalRsvpUrl ? 'RSVPs on Evite' : e.rsvpRequired || going[e.id] ? `${going[e.id] ?? 0} going` : 'No RSVP needed'
          }`,
        }))}
      />
      <Panel
        title="Scheduled Announcements"
        icon={Megaphone}
        count={scheduled.length}
        countLabel="scheduled"
        viewAll="/portal/announcements"
        empty="Nothing scheduled."
        items={scheduled.map((a) => ({
          key: a.id,
          to: `/portal/announcements/${a.id}`,
          title: a.title,
          detail: `Goes live ${a.scheduledAt ? formatDateTimeInTZ(a.scheduledAt) : ''}`,
        }))}
      />
      <Panel
        title="Polls Closing This Week"
        icon={Vote}
        count={closingPolls.length}
        countLabel="closing within 7 days"
        viewAll="/portal/announcements/polls"
        empty="No polls closing this week."
        items={closingPolls.map((p) => ({
          key: p.id,
          to: `/portal/announcements/polls/${p.id}`,
          title: p.question,
          detail: `Closes ${formatDateTimeInTZ(p.closesAt)} · ${(pollResponses[p.id] ?? []).length} of ${TOTAL_UNITS} units`,
        }))}
      />
      <div className="flex items-start gap-3 border border-dashed border-lake/20 p-5 text-[14px] leading-6 text-lake/60 md:col-span-2 xl:col-span-2">
        <Clock size={16} className="mt-1 shrink-0" aria-hidden="true" />
        <p>
          {stillExpected > 0
            ? `${stillExpected} visitor${stillExpected === 1 ? '' : 's'} still expected today. `
            : 'All of today’s visitors have checked in. '}
          Counts update whenever you open this page. Each item links to the page where you can act on it.
        </p>
      </div>
    </div>
  );
}

export function StaffDashboardPage() {
  const { user } = useAuth();
  const isStaff = user?.role === 'staff';

  return (
    <>
      <Head>
        <title>Staff Dashboard | Owner Portal | Lakeside Tower</title>
        <meta name="robots" content="noindex, nofollow" />
      </Head>
      <PortalLayout>
        <div className="container-wide py-12">
          <PortalPageHeader
            title="Staff Dashboard"
            intro={isStaff ? 'What needs attention across the portal today.' : undefined}
          />
          {isStaff ? (
            <Dashboard />
          ) : (
            <div className="mt-8 flex gap-3 border border-lake/10 bg-white p-6 break-words">
              <Lock size={20} className="mt-0.5 shrink-0 text-brass-on-light" aria-hidden="true" />
              <div>
                <p className="serif text-2xl text-lake">This page is for building staff.</p>
                <p className="mt-2 text-[15px] leading-6 text-lake/70">
                  It gathers the requests and tasks staff handle each day. Everything you need is on the{' '}
                  <Link to="/portal" className="font-semibold text-brass-on-light hover:underline">portal home page</Link>{' '}
                  and under <Link to="/portal/services" className="font-semibold text-brass-on-light hover:underline">Services</Link>.
                </p>
              </div>
            </div>
          )}
        </div>
      </PortalLayout>
    </>
  );
}
