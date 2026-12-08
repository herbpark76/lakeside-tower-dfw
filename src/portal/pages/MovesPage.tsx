import { useState, type FormEvent, type ReactNode } from 'react';
import { Head } from 'vite-react-ssg';
import { CheckCircle2 } from 'lucide-react';
import { PortalLayout } from '../components/PortalLayout';
import { PortalPageHeader, PortalSection } from '../components/PortalUI';
import {
  BackLink,
  DecisionPanel,
  EmptyNote,
  ErrorNote,
  RoleNote,
  SamplePill,
  StatusChip,
} from '../components/ServiceUI';
import {
  checkboxLabelClass,
  inputClass,
  labelClass,
  primaryButtonClass,
  secondaryButtonClass,
} from '../components/formStyles';
import { useAuth, type PortalUser } from '../auth/AuthContext';
import { useMoves } from '../data/hooks';
import { addDays, formatDay, holdsElevator, MOVE_STATUS, TIME_WINDOWS, todayKey } from '../utils/serviceRules';
import type { MoveRequest, MoveStatus, MoveType, TimeWindow } from '../data/types';

const MOVE_TYPES: MoveType[] = ['Move In', 'Move Out', 'Large Delivery', 'Contractor Load-In'];

// Sample house rules — for the board to confirm.
const HOUSE_RULES = [
  'Book at least 3 business days ahead. Moves and deliveries aren’t allowed on holidays.',
  'Only one service-elevator booking per time window, so each mover has the elevator to themselves.',
  'Movers and contractors must show a certificate of insurance at the front desk before starting.',
  'Use the loading dock and service elevator only. The front lobby and passenger elevators are off-limits for moving.',
  'Elevator pads go up before the move; staff will hang them when you arrive.',
  'Leave hallways and the dock clean. Cleanup or damage charges may apply.',
];

const windowLabel = (w: TimeWindow) => {
  const t = TIME_WINDOWS.find((x) => x.id === w);
  return t ? `${t.label} (${t.hours})` : w;
};

function MoveCard({ m, showWho, children }: { m: MoveRequest; showWho: boolean; children?: ReactNode }) {
  const s = MOVE_STATUS[m.status];
  return (
    <li className="border border-lake/10 bg-white p-5 break-words">
      <div className="flex flex-wrap items-center gap-2">
        <h4 className="serif min-w-0 text-xl leading-snug text-lake">{m.type}</h4>
        <StatusChip label={s.label} chip={s.chip} />
      </div>
      <p className="mt-1 text-[15px] font-semibold text-lake/80">
        {formatDay(m.date)} · {windowLabel(m.window)}
      </p>
      <p className="mt-1 text-[14px] text-lake/60">
        {m.company} · {m.needsElevator ? 'Service elevator' : 'No service elevator'}
        {showWho && <> · {m.residentName}, {m.unit}</>}
      </p>
      {m.notes && <p className="mt-2 text-[15px] leading-6 text-lake/70">{m.notes}</p>}
      {m.staffNote && (
        <p className="mt-2 border-l-2 border-brass/50 pl-3 text-[14px] leading-6 text-lake/70">
          <span className="font-semibold">Note from staff:</span> {m.staffNote}
        </p>
      )}
      {children}
    </li>
  );
}

function MoveForm({
  user,
  moves,
  onCreate,
}: {
  user: PortalUser;
  moves: MoveRequest[];
  onCreate: ReturnType<typeof useMoves>['createMove'];
}) {
  const [type, setType] = useState<MoveType | ''>('');
  const [date, setDate] = useState('');
  const [timeWindow, setTimeWindow] = useState<TimeWindow | ''>('');
  const [company, setCompany] = useState('');
  const [needsElevator, setNeedsElevator] = useState(true);
  const [notes, setNotes] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState<MoveRequest | null>(null);
  const [busy, setBusy] = useState(false);

  const takenWindows = date
    ? moves.filter((m) => holdsElevator(m) && m.date === date).map((m) => m.window)
    : [];

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!type || !timeWindow) {
      setError('Please choose a request type and a time window.');
      return;
    }
    setBusy(true);
    const result = await onCreate({
      type,
      date,
      window: timeWindow,
      company: company.trim(),
      needsElevator,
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
    setType('');
    setDate('');
    setTimeWindow('');
    setCompany('');
    setNotes('');
    setNeedsElevator(true);
  };

  if (done) {
    return (
      <div role="status" className="mt-6 border border-green-600/20 bg-green-50 p-6 break-words">
        <p className="flex items-center gap-2 text-[16px] font-semibold text-green-800">
          <CheckCircle2 size={18} /> Request sent.
        </p>
        <p className="mt-2 text-[15px] leading-6 text-lake/70">
          {done.type} on {formatDay(done.date)}, {windowLabel(done.window).toLowerCase()}.
          {done.needsElevator && ' The service elevator is held for you while staff confirm.'} It&rsquo;s
          listed under My Requests.
        </p>
        <button type="button" onClick={() => setDone(null)} className={`mt-4 ${secondaryButtonClass}`}>
          Make another request
        </button>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="mt-6 space-y-5 border border-lake/10 bg-white p-6">
      <div className="grid gap-5 sm:grid-cols-2">
        <div>
          <label htmlFor="move-type" className={labelClass}>Request type</label>
          <select id="move-type" value={type} onChange={(e) => setType(e.target.value as MoveType)} className={`mt-1.5 ${inputClass}`}>
            <option value="" disabled>Choose a type</option>
            {MOVE_TYPES.map((t) => <option key={t} value={t}>{t}</option>)}
          </select>
        </div>
        <div>
          <label htmlFor="move-date" className={labelClass}>Date</label>
          <input
            id="move-date"
            type="date"
            min={todayKey()}
            value={date}
            onChange={(e) => {
              setDate(e.target.value);
              setTimeWindow('');
            }}
            className={`mt-1.5 ${inputClass}`}
          />
        </div>
      </div>

      <fieldset>
        <legend className={labelClass}>Time window</legend>
        <div className="mt-1.5 grid gap-2 sm:grid-cols-3">
          {TIME_WINDOWS.map((w) => {
            const taken = needsElevator && takenWindows.includes(w.id);
            const selected = timeWindow === w.id;
            return (
              <label
                key={w.id}
                className={`flex items-start gap-3 border p-3 ${
                  taken
                    ? 'cursor-not-allowed border-lake/10 bg-lake/5 opacity-70'
                    : selected
                      ? 'cursor-pointer border-brass ring-1 ring-brass/40'
                      : 'cursor-pointer border-lake/15 hover:border-brass/60'
                }`}
              >
                <input
                  type="radio"
                  name="move-window"
                  value={w.id}
                  checked={selected}
                  disabled={taken}
                  onChange={() => setTimeWindow(w.id)}
                  className="mt-1 h-4 w-4 accent-lake"
                />
                <span>
                  <span className="block text-[15px] font-semibold text-lake">{w.label}</span>
                  <span className="block text-[13px] text-lake/60">
                    {taken ? 'Service elevator taken' : w.hours}
                  </span>
                </span>
              </label>
            );
          })}
        </div>
        {!date && <p className="mt-1.5 text-[13px] text-lake/55">Pick a date to see which windows are free.</p>}
      </fieldset>

      <div className="grid gap-5 sm:grid-cols-2">
        <div>
          <label htmlFor="move-company" className={labelClass}>Company name</label>
          <input
            id="move-company"
            type="text"
            maxLength={100}
            value={company}
            onChange={(e) => setCompany(e.target.value)}
            placeholder="Moving or delivery company"
            className={`mt-1.5 ${inputClass}`}
          />
        </div>
        <div className="flex items-end pb-2">
          <label className={checkboxLabelClass}>
            <input
              type="checkbox"
              checked={needsElevator}
              onChange={(e) => {
                setNeedsElevator(e.target.checked);
                setTimeWindow('');
              }}
              className="h-4 w-4 accent-lake"
            />
            Service elevator needed
          </label>
        </div>
      </div>

      <div>
        <label htmlFor="move-notes" className={labelClass}>Notes</label>
        <textarea
          id="move-notes"
          rows={3}
          maxLength={500}
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          placeholder="What's coming in or out, truck size, anything staff should know"
          className={`mt-1.5 ${inputClass}`}
        />
      </div>

      {error && <ErrorNote>{error}</ErrorNote>}
      <button type="submit" disabled={busy} className={primaryButtonClass}>
        {busy ? 'Sending…' : 'Send request'}
      </button>
    </form>
  );
}

export function MovesPage() {
  const { user } = useAuth();
  const { moves, loading, createMove, updateMoveStatus } = useMoves();
  const today = todayKey();
  const isStaff = user?.role === 'staff';
  const isBoard = user?.role === 'board';

  const mine = moves.filter((m) => m.userId === user?.id);
  const pending = moves.filter((m) => m.status === 'requested');
  const confirmedUpcoming = moves.filter((m) => m.status === 'confirmed');
  // Staff already see requested and confirmed items in their own sections above.
  const shownElsewhere = (m: MoveRequest) =>
    m.status === 'requested' || (isStaff && m.status === 'confirmed');
  const allUpcoming = moves.filter((m) => m.date >= today && !shownElsewhere(m));
  const allPast = moves.filter((m) => m.date < today && !shownElsewhere(m)).reverse();

  // Next 7 days: which service-elevator windows are taken (shown to everyone; no names for owners).
  const nextDays = Array.from({ length: 7 }, (_, i) => addDays(today, i));

  const decide = async (id: string, status: string, note: string) => {
    const result = await updateMoveStatus(id, status as MoveStatus, note || undefined);
    return result.ok ? null : result.error;
  };

  return (
    <>
      <Head>
        <title>Moves &amp; Deliveries | Owner Portal | Lakeside Tower</title>
        <meta name="description" content="Book the service elevator for moves, deliveries and contractor load-ins." />
        <meta name="robots" content="noindex, nofollow" />
      </Head>
      <PortalLayout>
        <div className="container-wide py-12">
          <BackLink to="/portal/services" label="Services" />
          <PortalPageHeader
            title="Moves & Deliveries"
            intro="Book the service elevator and loading dock for a move, a large delivery or a contractor load-in."
          />
          <RoleNote>
            {isStaff
              ? 'You see every request in the building, with new requests first. Confirm or decline each one, then mark it completed afterward.'
              : isBoard
                ? 'You can make requests for your own unit, and you see every request in the building (read-only). Staff confirm or decline them.'
                : 'You see which service-elevator windows are taken and your own requests. Other owners’ details stay private.'}
          </RoleNote>

          {loading || !user ? (
            <p className="mt-8 text-lake/40">Loading…</p>
          ) : (
            <>
              {isStaff && (
                <PortalSection id="awaiting-confirmation" title="Awaiting Confirmation">
                  {pending.length === 0 ? (
                    <EmptyNote>No requests waiting. You&rsquo;re all caught up.</EmptyNote>
                  ) : (
                    <ul className="mt-6 grid gap-4 lg:grid-cols-2">
                      {pending.map((m) => (
                        <MoveCard key={m.id} m={m} showWho>
                          <DecisionPanel
                            id={m.id}
                            options={[
                              { status: 'confirmed', label: 'Confirm', tone: 'approve' },
                              { status: 'declined', label: 'Decline', tone: 'decline' },
                            ]}
                            onDecide={(status, note) => decide(m.id, status, note)}
                          />
                        </MoveCard>
                      ))}
                    </ul>
                  )}
                </PortalSection>
              )}

              <PortalSection
                id="elevator"
                title="Service Elevator, Next 7 Days"
                intro="Taken windows can't be booked. Requests hold their window while staff review them."
              >
                <div className="mt-6 overflow-x-auto border border-lake/10 bg-white">
                  <table className="w-full min-w-[320px] border-collapse text-left text-[14px]">
                    <thead>
                      <tr className="border-b border-lake/10">
                        <th scope="col" className="p-3 font-semibold text-lake/70">Day</th>
                        {TIME_WINDOWS.map((w) => (
                          <th key={w.id} scope="col" className="p-3 font-semibold text-lake/70">{w.label}</th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {nextDays.map((day) => (
                        <tr key={day} className="border-b border-lake/10 last:border-b-0">
                          <th scope="row" className="p-3 font-semibold text-lake">{formatDay(day)}</th>
                          {TIME_WINDOWS.map((w) => {
                            const m = moves.find((x) => holdsElevator(x) && x.date === day && x.window === w.id);
                            return (
                              <td key={w.id} className="p-3">
                                {m ? (
                                  <span className="text-lake/70">
                                    {m.userId === user.id ? 'You' : isStaff || isBoard ? m.unit : 'Taken'}
                                  </span>
                                ) : (
                                  <span className="text-green-700">Open</span>
                                )}
                              </td>
                            );
                          })}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </PortalSection>

              {!isStaff && (
                <>
                  <PortalSection id="before-you-book" title="Before You Book">
                    <div className="mt-3"><SamplePill /></div>
                    <ul className="mt-5 list-disc space-y-2 pl-5 text-[15px] leading-6 text-lake/75 marker:text-brass">
                      {HOUSE_RULES.map((r) => <li key={r}>{r}</li>)}
                    </ul>
                  </PortalSection>

                  <PortalSection id="request" title="Request a Move or Delivery">
                    <MoveForm user={user} moves={moves} onCreate={createMove} />
                  </PortalSection>

                  <PortalSection id="my-requests" title="My Requests">
                    {mine.length === 0 ? (
                      <EmptyNote>You haven&rsquo;t made any requests yet.</EmptyNote>
                    ) : (
                      <ul className="mt-6 grid gap-4 lg:grid-cols-2">
                        {[...mine].reverse().map((m) => (
                          <MoveCard key={m.id} m={m} showWho={false}>
                            {(m.status === 'requested' || m.status === 'confirmed') && m.date >= today && (
                              <button
                                type="button"
                                onClick={() => updateMoveStatus(m.id, 'cancelled')}
                                className="mt-4 text-[13px] font-semibold text-red-700 hover:text-red-900"
                              >
                                Cancel this request
                              </button>
                            )}
                          </MoveCard>
                        ))}
                      </ul>
                    )}
                  </PortalSection>
                </>
              )}

              {isStaff && confirmedUpcoming.length > 0 && (
                <PortalSection id="confirmed" title="Confirmed" intro="Mark each one completed once it's done.">
                  <ul className="mt-6 grid gap-4 lg:grid-cols-2">
                    {confirmedUpcoming.map((m) => (
                      <MoveCard key={m.id} m={m} showWho>
                        <button
                          type="button"
                          onClick={() => updateMoveStatus(m.id, 'completed')}
                          className={`mt-4 ${secondaryButtonClass}`}
                        >
                          Mark completed
                        </button>
                      </MoveCard>
                    ))}
                  </ul>
                </PortalSection>
              )}

              {(isStaff || isBoard) && (
                <PortalSection
                  id="all-requests"
                  title="All Requests"
                  intro={isBoard ? 'Read-only. Staff confirm and decline requests.' : 'Everything that isn’t waiting on you.'}
                >
                  {isBoard && pending.length > 0 && (
                    <>
                      <h3 className="serif mt-6 text-2xl text-lake">Waiting for Staff</h3>
                      <ul className="mt-4 grid gap-4 lg:grid-cols-2">
                        {pending.map((m) => <MoveCard key={m.id} m={m} showWho />)}
                      </ul>
                    </>
                  )}
                  <h3 className="serif mt-8 text-2xl text-lake">Upcoming</h3>
                  {allUpcoming.length === 0 ? (
                    <EmptyNote>Nothing upcoming.</EmptyNote>
                  ) : (
                    <ul className="mt-4 grid gap-4 lg:grid-cols-2">
                      {allUpcoming.map((m) => <MoveCard key={m.id} m={m} showWho />)}
                    </ul>
                  )}
                  {allPast.length > 0 && (
                    <>
                      <h3 className="serif mt-8 text-2xl text-lake">Past</h3>
                      <ul className="mt-4 grid gap-4 lg:grid-cols-2">
                        {allPast.map((m) => <MoveCard key={m.id} m={m} showWho />)}
                      </ul>
                    </>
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
