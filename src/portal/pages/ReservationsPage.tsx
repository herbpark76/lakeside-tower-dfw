import { useState, type FormEvent, type ReactNode } from 'react';
import { Head } from 'vite-react-ssg';
import { CheckCircle2, ChevronLeft, ChevronRight, Users } from 'lucide-react';
import { PortalLayout } from '../components/PortalLayout';
import { PortalPageHeader, PortalSection, FilterPills } from '../components/PortalUI';
import {
  BackLink,
  DecisionPanel,
  EmptyNote,
  ErrorNote,
  RoleNote,
  SamplePill,
  StatusChip,
} from '../components/ServiceUI';
import { inputClass, labelClass, primaryButtonClass, secondaryButtonClass } from '../components/formStyles';
import { useAuth, type PortalUser } from '../auth/AuthContext';
import { useReservations, useSpaces } from '../data/hooks';
import {
  addDays,
  describeReservationTime,
  formatClock,
  formatDay,
  RESERVATION_STATUS,
  reservationOnDay,
  todayKey,
} from '../utils/serviceRules';
import type { BookableSpace, Reservation, ReservationStatus } from '../data/types';

function timeOptions(space: BookableSpace): string[] {
  const out: string[] = [];
  for (let h = space.openHour ?? 8; h <= (space.closeHour ?? 22); h++) {
    out.push(`${String(h).padStart(2, '0')}:00`);
    if (h < (space.closeHour ?? 22)) out.push(`${String(h).padStart(2, '0')}:30`);
  }
  return out;
}

// ---------------------------------------------------------------------------
// Week view
// ---------------------------------------------------------------------------

function WeekView({
  spaces,
  reservations,
  user,
}: {
  spaces: BookableSpace[];
  reservations: Reservation[];
  user: PortalUser;
}) {
  const [spaceId, setSpaceId] = useState(spaces[0]?.id ?? '');
  const [weekOffset, setWeekOffset] = useState(0);
  const today = todayKey();
  const start = addDays(today, weekOffset * 7);
  const days = Array.from({ length: 7 }, (_, i) => addDays(start, i));
  const space = spaces.find((s) => s.id === spaceId);
  const showWho = user.role !== 'owner';

  const active = reservations.filter(
    (r) => r.spaceId === spaceId && (r.status === 'approved' || r.status === 'requested'),
  );

  return (
    <>
      <FilterPills
        label="Choose a space"
        options={spaces.map((s) => ({ value: s.id, label: s.name }))}
        value={spaceId}
        onChange={setSpaceId}
      />
      <div className="mt-6 flex flex-wrap items-center justify-between gap-3">
        <p className="serif text-xl text-lake">
          {space?.name}: {formatDay(days[0])} – {formatDay(days[6])}
        </p>
        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => setWeekOffset((w) => Math.max(0, w - 1))}
            disabled={weekOffset === 0}
            className={`${secondaryButtonClass} inline-flex items-center gap-1 disabled:opacity-40`}
          >
            <ChevronLeft size={14} /> Earlier
          </button>
          <button
            type="button"
            onClick={() => setWeekOffset((w) => Math.min(8, w + 1))}
            className={`${secondaryButtonClass} inline-flex items-center gap-1`}
          >
            Later <ChevronRight size={14} />
          </button>
        </div>
      </div>
      <ol className="mt-4 grid gap-2 md:grid-cols-7">
        {days.map((day) => {
          const items = active
            .filter((r) => reservationOnDay(r, day))
            .sort((a, b) => (a.startTime ?? '').localeCompare(b.startTime ?? ''));
          return (
            <li
              key={day}
              className={`min-h-[96px] border bg-white p-3 break-words ${
                day === today ? 'border-brass' : 'border-lake/10'
              }`}
            >
              <p className="text-[13px] font-semibold text-lake/70">
                {formatDay(day)}
                {day === today && <span className="ml-1 text-brass-on-light">· Today</span>}
              </p>
              {items.length === 0 ? (
                <p className="mt-2 text-[13px] text-green-700">Open</p>
              ) : (
                <ul className="mt-2 space-y-1.5">
                  {items.map((r) => {
                    const mine = r.userId === user.id;
                    const approved = r.status === 'approved';
                    return (
                      <li
                        key={r.id}
                        className={`rounded px-2 py-1 text-[12px] leading-5 ${
                          approved ? 'bg-lake text-cream' : 'border border-dashed border-amber-500/60 bg-amber-50 text-amber-800'
                        }`}
                      >
                        <span className="block font-semibold">
                          {r.startTime && r.endTime
                            ? `${formatClock(r.startTime)}–${formatClock(r.endTime)}`
                            : 'Overnight stay'}
                        </span>
                        <span className="block">
                          {approved ? 'Booked' : 'Requested'}
                          {mine ? ' · You' : showWho ? ` · ${r.unit}` : ''}
                        </span>
                      </li>
                    );
                  })}
                </ul>
              )}
            </li>
          );
        })}
      </ol>
      <p className="mt-3 text-[13px] leading-5 text-lake/60">
        Dark blocks are approved bookings. Dashed blocks are requests waiting for staff; the time may
        still be available until one is approved.
      </p>
    </>
  );
}

// ---------------------------------------------------------------------------
// Request form
// ---------------------------------------------------------------------------

function RequestForm({
  spaces,
  user,
  onCreate,
}: {
  spaces: BookableSpace[];
  user: PortalUser;
  onCreate: ReturnType<typeof useReservations>['createReservation'];
}) {
  const [spaceId, setSpaceId] = useState('');
  const [date, setDate] = useState('');
  const [nights, setNights] = useState(1);
  const [startTime, setStartTime] = useState('');
  const [endTime, setEndTime] = useState('');
  const [guests, setGuests] = useState('');
  const [notes, setNotes] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState<Reservation | null>(null);
  const [busy, setBusy] = useState(false);
  const space = spaces.find((s) => s.id === spaceId);
  const times = space && space.bookingType === 'timeblock' ? timeOptions(space) : [];

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!space) {
      setError('Please choose a space.');
      return;
    }
    setBusy(true);
    const overnight = space.bookingType === 'overnight';
    const result = await onCreate({
      spaceId: space.id,
      startDate: date,
      endDate: overnight && date ? addDays(date, nights) : date,
      startTime: overnight ? undefined : startTime,
      endTime: overnight ? undefined : endTime,
      guests: Number(guests),
      notes: notes.trim(),
      userId: user.id,
      residentName: user.displayName,
      unit: user.unit,
    });
    setBusy(false);
    if (!result.ok) {
      setError(result.error);
      return;
    }
    setError(null);
    setDone(result.value);
    setDate('');
    setStartTime('');
    setEndTime('');
    setGuests('');
    setNotes('');
    setNights(1);
  };

  if (done) {
    return (
      <div role="status" className="mt-6 border border-green-600/20 bg-green-50 p-6 break-words">
        <p className="flex items-center gap-2 text-[16px] font-semibold text-green-800">
          <CheckCircle2 size={18} /> Request sent.
        </p>
        <p className="mt-2 text-[15px] leading-6 text-lake/70">
          {spaces.find((s) => s.id === done.spaceId)?.name}, {describeReservationTime(done)}. It&rsquo;s
          listed under My Reservations as &ldquo;Requested&rdquo; until staff approve or decline it.
        </p>
        <button type="button" onClick={() => setDone(null)} className={`mt-4 ${secondaryButtonClass}`}>
          Request another
        </button>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="mt-6 space-y-5 border border-lake/10 bg-white p-6">
      <div className="grid gap-5 sm:grid-cols-2">
        <div>
          <label htmlFor="resv-space" className={labelClass}>Space</label>
          <select
            id="resv-space"
            value={spaceId}
            onChange={(e) => {
              setSpaceId(e.target.value);
              setStartTime('');
              setEndTime('');
              setNights(1);
            }}
            className={`mt-1.5 ${inputClass}`}
          >
            <option value="" disabled>Choose a space</option>
            {spaces.map((s) => (
              <option key={s.id} value={s.id}>{s.name}</option>
            ))}
          </select>
          {space && <p className="mt-1.5 text-[13px] text-lake/60">{space.rule} Up to {space.capacity} guests.</p>}
        </div>
        <div>
          <label htmlFor="resv-date" className={labelClass}>
            {space?.bookingType === 'overnight' ? 'First night' : 'Date'}
          </label>
          <input
            id="resv-date"
            type="date"
            min={todayKey()}
            value={date}
            onChange={(e) => setDate(e.target.value)}
            className={`mt-1.5 ${inputClass}`}
          />
        </div>
      </div>

      {space?.bookingType === 'overnight' && (
        <div className="sm:w-1/2 sm:pr-2.5">
          <label htmlFor="resv-nights" className={labelClass}>Nights</label>
          <select
            id="resv-nights"
            value={nights}
            onChange={(e) => setNights(Number(e.target.value))}
            className={`mt-1.5 ${inputClass}`}
          >
            {Array.from({ length: space.maxNights ?? 3 }, (_, i) => i + 1).map((n) => (
              <option key={n} value={n}>{n} night{n === 1 ? '' : 's'}</option>
            ))}
          </select>
          {date && <p className="mt-1.5 text-[13px] text-lake/60">Check-out {formatDay(addDays(date, nights))}</p>}
        </div>
      )}

      {space?.bookingType === 'timeblock' && (
        <div className="grid gap-5 sm:grid-cols-2">
          <div>
            <label htmlFor="resv-start" className={labelClass}>Start time</label>
            <select id="resv-start" value={startTime} onChange={(e) => setStartTime(e.target.value)} className={`mt-1.5 ${inputClass}`}>
              <option value="" disabled>Choose</option>
              {times.slice(0, -1).map((t) => <option key={t} value={t}>{formatClock(t)}</option>)}
            </select>
          </div>
          <div>
            <label htmlFor="resv-end" className={labelClass}>End time</label>
            <select id="resv-end" value={endTime} onChange={(e) => setEndTime(e.target.value)} className={`mt-1.5 ${inputClass}`}>
              <option value="" disabled>Choose</option>
              {times.filter((t) => !startTime || t > startTime).map((t) => <option key={t} value={t}>{formatClock(t)}</option>)}
            </select>
          </div>
        </div>
      )}

      <div className="grid gap-5 sm:grid-cols-2">
        <div>
          <label htmlFor="resv-guests" className={labelClass}>Number of guests</label>
          <input
            id="resv-guests"
            type="number"
            min={1}
            max={space?.capacity}
            value={guests}
            onChange={(e) => setGuests(e.target.value)}
            className={`mt-1.5 ${inputClass}`}
          />
        </div>
        <div>
          <label htmlFor="resv-notes" className={labelClass}>Purpose or notes</label>
          <input
            id="resv-notes"
            type="text"
            maxLength={200}
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="e.g. Family visiting, birthday dinner"
            className={`mt-1.5 ${inputClass}`}
          />
        </div>
      </div>

      {error && <ErrorNote>{error}</ErrorNote>}
      <button type="submit" disabled={busy} className={primaryButtonClass}>
        {busy ? 'Sending…' : 'Request reservation'}
      </button>
    </form>
  );
}

// ---------------------------------------------------------------------------
// Reservation card
// ---------------------------------------------------------------------------

function ReservationCard({
  r,
  space,
  showWho,
  children,
}: {
  r: Reservation;
  space?: BookableSpace;
  showWho: boolean;
  children?: ReactNode;
}) {
  const s = RESERVATION_STATUS[r.status];
  return (
    <li className="border border-lake/10 bg-white p-5 break-words">
      <div className="flex flex-wrap items-center gap-2">
        <h4 className="serif min-w-0 text-xl leading-snug text-lake">{space?.name ?? 'Space'}</h4>
        <StatusChip label={s.label} chip={s.chip} />
      </div>
      <p className="mt-1 text-[15px] font-semibold text-lake/80">{describeReservationTime(r)}</p>
      <p className="mt-1 flex items-center gap-1.5 text-[14px] text-lake/60">
        <Users size={14} aria-hidden="true" /> {r.guests} guest{r.guests === 1 ? '' : 's'}
        {showWho && <> · {r.residentName}, {r.unit}</>}
      </p>
      {r.notes && <p className="mt-2 text-[15px] leading-6 text-lake/70">{r.notes}</p>}
      {r.staffNote && (
        <p className="mt-2 border-l-2 border-brass/50 pl-3 text-[14px] leading-6 text-lake/70">
          <span className="font-semibold">Note from staff:</span> {r.staffNote}
        </p>
      )}
      {children}
    </li>
  );
}

// ---------------------------------------------------------------------------
// Page
// ---------------------------------------------------------------------------

const ALL_FILTERS: { value: ReservationStatus | 'all'; label: string }[] = [
  { value: 'all', label: 'All' },
  { value: 'requested', label: 'Requested' },
  { value: 'approved', label: 'Approved' },
  { value: 'declined', label: 'Declined' },
  { value: 'cancelled', label: 'Cancelled' },
];

export function ReservationsPage() {
  const { user } = useAuth();
  const { spaces, loading: spacesLoading } = useSpaces();
  const { reservations, loading, createReservation, updateReservationStatus } = useReservations();
  const [allFilter, setAllFilter] = useState<ReservationStatus | 'all'>('all');
  const [cancelError, setCancelError] = useState<string | null>(null);

  const today = todayKey();
  const spaceById = (id: string) => spaces.find((s) => s.id === id);
  const isStaff = user?.role === 'staff';
  const isBoard = user?.role === 'board';
  const canBook = !isStaff;

  const mine = reservations.filter((r) => r.userId === user?.id);
  const myUpcoming = mine.filter((r) => r.endDate >= today);
  const myPast = mine.filter((r) => r.endDate < today).reverse();
  const pending = reservations.filter((r) => r.status === 'requested' && r.endDate >= today);
  const allUpcoming = reservations.filter(
    (r) => r.endDate >= today && (allFilter === 'all' || r.status === allFilter),
  );

  const cancel = async (id: string) => {
    const result = await updateReservationStatus(id, 'cancelled');
    setCancelError(result.ok ? null : result.error);
  };

  const ready = !loading && !spacesLoading && user;

  return (
    <>
      <Head>
        <title>Amenity Reservations | Owner Portal | Lakeside Tower</title>
        <meta name="description" content="Reserve guest suites and shared rooms at Lakeside Tower." />
        <meta name="robots" content="noindex, nofollow" />
      </Head>
      <PortalLayout>
        <div className="container-wide py-12">
          <BackLink to="/portal/services" label="Services" />
          <PortalPageHeader
            title="Amenity Reservations"
            intro="Book a guest suite or one of the shared rooms. Requests are confirmed by building staff."
          />
          <RoleNote>
            {isStaff
              ? 'You see every reservation in the building, with requests waiting for a decision first. Approve or decline each one, with an optional note to the owner.'
              : isBoard
                ? 'You can request reservations for your own unit, and you see every reservation in the building (read-only). Staff approve or decline requests.'
                : 'You see the calendar for each space and your own reservations. Other owners’ bookings show only as “Booked.”'}
          </RoleNote>

          {!ready ? (
            <p className="mt-8 text-lake/40">Loading…</p>
          ) : (
            <>
              {isStaff && (
                <PortalSection
                  id="awaiting-approval"
                  title="Awaiting Approval"
                  intro="Approving is blocked if it would overlap an approved booking."
                >
                  {pending.length === 0 ? (
                    <EmptyNote>No requests waiting. You&rsquo;re all caught up.</EmptyNote>
                  ) : (
                    <ul className="mt-6 grid gap-4 lg:grid-cols-2">
                      {pending.map((r) => (
                        <ReservationCard key={r.id} r={r} space={spaceById(r.spaceId)} showWho>
                          <DecisionPanel
                            id={r.id}
                            options={[
                              { status: 'approved', label: 'Approve', tone: 'approve' },
                              { status: 'declined', label: 'Decline', tone: 'decline' },
                            ]}
                            onDecide={async (status, note) => {
                              const result = await updateReservationStatus(
                                r.id,
                                status as ReservationStatus,
                                note || undefined,
                              );
                              return result.ok ? null : result.error;
                            }}
                          />
                        </ReservationCard>
                      ))}
                    </ul>
                  )}
                </PortalSection>
              )}

              <PortalSection id="spaces" title="Spaces">
                <div className="mt-3"><SamplePill /></div>
                <ul className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                  {spaces.map((s) => (
                    <li key={s.id} className="border border-lake/10 bg-white p-5 break-words">
                      <h3 className="serif text-xl text-lake">{s.name}</h3>
                      <p className="mt-1.5 text-[15px] leading-6 text-lake/70">{s.description}</p>
                      <p className="mt-3 text-[14px] text-lake/60">
                        Up to {s.capacity} guests · {s.rule}
                      </p>
                    </li>
                  ))}
                </ul>
              </PortalSection>

              <PortalSection id="week-view" title="Week View">
                <WeekView spaces={spaces} reservations={reservations} user={user} />
              </PortalSection>

              {canBook && (
                <PortalSection
                  id="request"
                  title="Request a Reservation"
                  intro="If the time overlaps an approved booking you'll see a message right away."
                >
                  <RequestForm spaces={spaces} user={user} onCreate={createReservation} />
                </PortalSection>
              )}

              {canBook && (
                <PortalSection id="my-reservations" title="My Reservations">
                  {cancelError && <div className="mt-4"><ErrorNote>{cancelError}</ErrorNote></div>}
                  {myUpcoming.length === 0 ? (
                    <EmptyNote>You have no upcoming reservations.</EmptyNote>
                  ) : (
                    <ul className="mt-6 grid gap-4 lg:grid-cols-2">
                      {myUpcoming.map((r) => (
                        <ReservationCard key={r.id} r={r} space={spaceById(r.spaceId)} showWho={false}>
                          {(r.status === 'requested' || r.status === 'approved') && (
                            <button
                              type="button"
                              onClick={() => cancel(r.id)}
                              className="mt-4 text-[13px] font-semibold text-red-700 hover:text-red-900"
                            >
                              Cancel this reservation
                            </button>
                          )}
                        </ReservationCard>
                      ))}
                    </ul>
                  )}
                  {myPast.length > 0 && (
                    <>
                      <h3 className="serif mt-10 text-2xl text-lake">Past</h3>
                      <ul className="mt-4 grid gap-4 lg:grid-cols-2">
                        {myPast.map((r) => (
                          <ReservationCard key={r.id} r={r} space={spaceById(r.spaceId)} showWho={false} />
                        ))}
                      </ul>
                    </>
                  )}
                </PortalSection>
              )}

              {(isStaff || isBoard) && (
                <PortalSection
                  id="all-reservations"
                  title="All Upcoming Reservations"
                  intro={isBoard ? 'Read-only. Staff make the decisions.' : undefined}
                >
                  <FilterPills label="Filter by status" options={ALL_FILTERS} value={allFilter} onChange={setAllFilter} />
                  {allUpcoming.length === 0 ? (
                    <EmptyNote>Nothing to show for this filter.</EmptyNote>
                  ) : (
                    <ul className="mt-6 grid gap-4 lg:grid-cols-2">
                      {allUpcoming.map((r) => (
                        <ReservationCard key={r.id} r={r} space={spaceById(r.spaceId)} showWho />
                      ))}
                    </ul>
                  )}
                </PortalSection>
              )}
            </>
          )}
        </div>
      </PortalLayout>
    </>
  );
}
