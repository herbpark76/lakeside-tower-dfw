import { useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Head } from 'vite-react-ssg';
import { ArrowRight, FileText, MapPin, Plus } from 'lucide-react';
import { PortalLayout } from '../components/PortalLayout';
import { PortalPageHeader, PortalSection, FilterPills } from '../components/PortalUI';
import { BackLink, EmptyNote, ErrorNote, RoleNote } from '../components/ServiceUI';
import { inputClass, labelClass, primaryButtonClass, secondaryButtonClass } from '../components/formStyles';
import { useAuth } from '../auth/AuthContext';
import { useDocuments, useMeetings } from '../data/hooks';
import { formatEventRange, toChicagoISO, parseInstant } from '../lib/dates';
import type { Meeting, MeetingType } from '../data/types';

const MEETING_TYPES: MeetingType[] = ['Board Meeting', 'Town Hall', 'Annual Meeting', 'Committee'];

const FILTERS: { value: MeetingType | 'All'; label: string }[] = [
  { value: 'All', label: 'All' },
  ...MEETING_TYPES.map((t) => ({ value: t, label: t })),
];

function MeetingCard({ meeting, docCount }: { meeting: Meeting; docCount: number }) {
  return (
    <li>
      <Link
        to={`/portal/documents/meetings/${meeting.id}`}
        className="flex h-full flex-col border border-lake/10 bg-white p-5 break-words transition hover:border-brass"
      >
        <span className="eyebrow text-brass-on-light">{meeting.type}</span>
        <span className="serif mt-2 block text-xl leading-snug text-lake">{meeting.title}</span>
        <span className="mt-1 block text-[15px] text-lake/70">
          {formatEventRange(meeting.startsAt, meeting.endsAt)}
        </span>
        <span className="mt-1 flex items-center gap-1.5 text-[14px] text-lake/60">
          <MapPin size={14} aria-hidden="true" /> {meeting.location}
        </span>
        <span className="mt-auto flex items-center justify-between gap-2 pt-4 text-[13px] font-semibold text-brass-on-light">
          <span className="flex items-center gap-1.5 text-lake/60">
            {docCount > 0 && (
              <>
                <FileText size={14} aria-hidden="true" /> {docCount} document{docCount === 1 ? '' : 's'}
              </>
            )}
          </span>
          <span className="inline-flex items-center gap-1">
            Details <ArrowRight size={14} />
          </span>
        </span>
      </Link>
    </li>
  );
}

function AddMeetingForm({
  onCreate,
  onCancel,
}: {
  onCreate: (m: Omit<Meeting, 'id'>) => Promise<Meeting>;
  onCancel: () => void;
}) {
  const navigate = useNavigate();
  const [title, setTitle] = useState('');
  const [type, setType] = useState<MeetingType>('Board Meeting');
  const [date, setDate] = useState('');
  const [startTime, setStartTime] = useState('18:00');
  const [endTime, setEndTime] = useState('19:30');
  const [location, setLocation] = useState('Club Room');
  const [agenda, setAgenda] = useState('');
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !date || !location.trim()) {
      setError('Please fill in the title, date and location.');
      return;
    }
    if (endTime && endTime <= startTime) {
      setError('The end time needs to be after the start time.');
      return;
    }
    const created = await onCreate({
      title: title.trim(),
      type,
      startsAt: toChicagoISO(date, startTime),
      endsAt: endTime ? toChicagoISO(date, endTime) : undefined,
      location: location.trim(),
      agenda: agenda.trim(),
    });
    navigate(`/portal/documents/meetings/${created.id}`);
  };

  return (
    <form onSubmit={handleSubmit} noValidate className="mt-6 space-y-5 border border-lake/10 bg-white p-6">
      <div className="grid gap-5 sm:grid-cols-2">
        <div>
          <label htmlFor="mtg-title" className={labelClass}>Title</label>
          <input id="mtg-title" type="text" maxLength={120} value={title} onChange={(e) => setTitle(e.target.value)} placeholder="e.g. Monthly Board Meeting" className={`mt-1.5 ${inputClass}`} />
        </div>
        <div>
          <label htmlFor="mtg-type" className={labelClass}>Type</label>
          <select id="mtg-type" value={type} onChange={(e) => setType(e.target.value as MeetingType)} className={`mt-1.5 ${inputClass}`}>
            {MEETING_TYPES.map((t) => <option key={t} value={t}>{t}</option>)}
          </select>
        </div>
        <div>
          <label htmlFor="mtg-date" className={labelClass}>Date</label>
          <input id="mtg-date" type="date" value={date} onChange={(e) => setDate(e.target.value)} className={`mt-1.5 ${inputClass}`} />
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label htmlFor="mtg-start" className={labelClass}>Starts</label>
            <input id="mtg-start" type="time" value={startTime} onChange={(e) => setStartTime(e.target.value)} className={`mt-1.5 ${inputClass}`} />
          </div>
          <div>
            <label htmlFor="mtg-end" className={labelClass}>Ends</label>
            <input id="mtg-end" type="time" value={endTime} onChange={(e) => setEndTime(e.target.value)} className={`mt-1.5 ${inputClass}`} />
          </div>
        </div>
      </div>
      <div>
        <label htmlFor="mtg-location" className={labelClass}>Location</label>
        <input id="mtg-location" type="text" maxLength={120} value={location} onChange={(e) => setLocation(e.target.value)} className={`mt-1.5 ${inputClass}`} />
      </div>
      <div>
        <label htmlFor="mtg-agenda" className={labelClass}>Agenda (one item per line, or Markdown)</label>
        <textarea id="mtg-agenda" rows={6} value={agenda} onChange={(e) => setAgenda(e.target.value)} placeholder={'1. Call to order\n2. Approval of minutes\n3. Owner comments'} className={`mt-1.5 font-mono text-[13px] ${inputClass}`} />
      </div>
      {error && <ErrorNote>{error}</ErrorNote>}
      <div className="flex flex-wrap gap-2">
        <button type="submit" className={primaryButtonClass}>Add meeting</button>
        <button type="button" onClick={onCancel} className={secondaryButtonClass}>Cancel</button>
      </div>
    </form>
  );
}

export function MeetingsPage() {
  const { user } = useAuth();
  const { meetings, loading, createMeeting } = useMeetings();
  const { documents } = useDocuments();
  const [filter, setFilter] = useState<MeetingType | 'All'>('All');
  const [adding, setAdding] = useState(false);
  const canManage = user?.role === 'staff' || user?.role === 'board';

  const now = new Date().toISOString();
  const shown = meetings.filter((m) => filter === 'All' || m.type === filter);
  const isUpcoming = (m: Meeting) => parseInstant(m.endsAt ?? m.startsAt).toISOString() >= now;
  // Upcoming: soonest first. Past: most recent first.
  const upcoming = shown.filter(isUpcoming).sort((a, b) => a.startsAt.localeCompare(b.startsAt));
  const past = shown.filter((m) => !isUpcoming(m));
  const docCount = (id: string) => documents.filter((d) => d.relatedMeetingId === id).length;

  return (
    <>
      <Head>
        <title>Meetings | Owner Portal | Lakeside Tower</title>
        <meta name="description" content="Lakeside Tower board meetings, town halls and annual meetings." />
        <meta name="robots" content="noindex, nofollow" />
      </Head>
      <PortalLayout>
        <div className="container-wide py-12">
          <BackLink to="/portal/documents" label="Documents" />
          <PortalPageHeader
            title="Meetings"
            intro="Board meetings, town halls, annual meetings and committees, with agendas, recaps and documents."
          />
          <RoleNote>
            {canManage
              ? 'Everyone signed in sees every meeting. As board or staff, you can add a meeting, and edit its agenda and recap from the meeting’s page.'
              : 'Every meeting, with its agenda, a short recap afterward, and its documents. Board and staff keep these up to date.'}
          </RoleNote>

          {canManage && !adding && (
            <button
              type="button"
              onClick={() => setAdding(true)}
              className={`mt-6 inline-flex items-center gap-2 ${primaryButtonClass}`}
            >
              <Plus size={15} /> Add a meeting
            </button>
          )}
          {canManage && adding && (
            <PortalSection id="add-meeting" title="Add a Meeting">
              <AddMeetingForm onCreate={createMeeting} onCancel={() => setAdding(false)} />
            </PortalSection>
          )}

          <FilterPills label="Filter meetings by type" options={FILTERS} value={filter} onChange={setFilter} />

          {loading ? (
            <p className="mt-8 text-lake/40">Loading…</p>
          ) : (
            <>
              <PortalSection id="upcoming" title="Upcoming">
                {upcoming.length === 0 ? (
                  <EmptyNote>No upcoming meetings{filter !== 'All' ? ` of this type` : ''}.</EmptyNote>
                ) : (
                  <ul className="mt-6 grid gap-4 md:grid-cols-2 lg:grid-cols-3">
                    {upcoming.map((m) => <MeetingCard key={m.id} meeting={m} docCount={docCount(m.id)} />)}
                  </ul>
                )}
              </PortalSection>
              <PortalSection id="past" title="Past">
                {past.length === 0 ? (
                  <EmptyNote>No past meetings{filter !== 'All' ? ` of this type` : ''}.</EmptyNote>
                ) : (
                  <ul className="mt-6 grid gap-4 md:grid-cols-2 lg:grid-cols-3">
                    {past.map((m) => <MeetingCard key={m.id} meeting={m} docCount={docCount(m.id)} />)}
                  </ul>
                )}
              </PortalSection>
            </>
          )}
        </div>
      </PortalLayout>
    </>
  );
}
