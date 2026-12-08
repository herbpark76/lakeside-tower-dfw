import { useState, type FormEvent, type ReactNode } from 'react';
import { Head } from 'vite-react-ssg';
import { CheckCircle2, DoorOpen, Search, UserCheck } from 'lucide-react';
import { PortalLayout } from '../components/PortalLayout';
import { PortalPageHeader, PortalSection } from '../components/PortalUI';
import { BackLink, EmptyNote, ErrorNote, RoleNote, StatusChip } from '../components/ServiceUI';
import {
  checkboxLabelClass,
  inputClass,
  labelClass,
  primaryButtonClass,
  secondaryButtonClass,
} from '../components/formStyles';
import { useAuth, type PortalUser } from '../auth/AuthContext';
import { useVisitors } from '../data/hooks';
import { formatTimeInTZ } from '../lib/dates';
import {
  addDays,
  describeVisitorDates,
  nextVisitDay,
  todayKey,
  visitorExpectedOn,
} from '../utils/serviceRules';
import type { VisitorPass, VisitorType } from '../data/types';

const VISITOR_TYPES: VisitorType[] = ['Guest', 'Contractor', 'Cleaner', 'Delivery', 'Other'];

function VisitorCard({
  p,
  showWho,
  today,
  children,
}: {
  p: VisitorPass;
  showWho: boolean;
  today: string;
  children?: ReactNode;
}) {
  const checkedIn = p.checkIns[today];
  return (
    <li className="border border-lake/10 bg-white p-5 break-words">
      <div className="flex flex-wrap items-center gap-2">
        <h4 className="serif min-w-0 text-xl leading-snug text-lake">{p.visitorName}</h4>
        <StatusChip label={p.type} chip="border-lake/15 bg-lake/5 text-lake/70" />
        {p.status === 'cancelled' && (
          <StatusChip label="Cancelled" chip="border-red-600/20 bg-red-50 text-red-700" />
        )}
        {checkedIn && (
          <StatusChip label={`Checked in ${formatTimeInTZ(checkedIn)}`} chip="border-green-600/20 bg-green-50 text-green-700" />
        )}
      </div>
      {showWho && (
        <p className="mt-1 text-[15px] font-semibold text-lake/80">
          For {p.residentName}, {p.unit}
        </p>
      )}
      <p className="mt-1 text-[14px] text-lake/60">{describeVisitorDates(p)}</p>
      <p
        className={`mt-2 inline-flex items-center gap-1.5 text-[14px] font-semibold ${
          p.allowEntry ? 'text-amber-700' : 'text-lake/60'
        }`}
      >
        <DoorOpen size={15} aria-hidden="true" />
        {p.allowEntry ? 'May be let into the residence' : 'Not to be let in without the owner'}
      </p>
      {p.notes && <p className="mt-2 text-[15px] leading-6 text-lake/70">{p.notes}</p>}
      {children}
    </li>
  );
}

interface FormValues {
  visitorName: string;
  type: VisitorType | '';
  startDate: string;
  endDate: string;
  recurringWeekly: boolean;
  allowEntry: boolean;
  notes: string;
}

const EMPTY: FormValues = {
  visitorName: '',
  type: '',
  startDate: '',
  endDate: '',
  recurringWeekly: false,
  allowEntry: false,
  notes: '',
};

function VisitorForm({
  user,
  editing,
  onSave,
  onDoneEditing,
  saved,
  onSaved,
}: {
  user: PortalUser;
  editing: VisitorPass | null;
  onSave: ReturnType<typeof useVisitors>['saveVisitor'];
  onDoneEditing: () => void;
  saved: string | null;
  onSaved: (message: string | null) => void;
}) {
  const [values, setValues] = useState<FormValues>(
    editing
      ? {
          visitorName: editing.visitorName,
          type: editing.type,
          startDate: editing.startDate,
          endDate: editing.endDate,
          recurringWeekly: editing.recurringWeekly,
          allowEntry: editing.allowEntry,
          notes: editing.notes,
        }
      : EMPTY,
  );
  const [error, setError] = useState<string | null>(null);
  const set = (patch: Partial<FormValues>) => {
    setValues((v) => ({ ...v, ...patch }));
    onSaved(null);
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!values.type) {
      setError('Please choose a visitor type.');
      return;
    }
    if (values.recurringWeekly && !values.endDate) {
      setError('For a weekly visitor, please choose the last day as well.');
      return;
    }
    const result = await onSave(
      {
        visitorName: values.visitorName,
        type: values.type,
        startDate: values.startDate,
        endDate: values.endDate || values.startDate,
        recurringWeekly: values.recurringWeekly,
        allowEntry: values.allowEntry,
        notes: values.notes.trim(),
        userId: user.id,
        residentName: user.displayName,
        unit: user.unit,
      },
      editing?.id,
    );
    if (!result.ok) {
      setError(result.error);
      return;
    }
    setError(null);
    setValues(EMPTY);
    if (editing) onDoneEditing();
    onSaved(
      editing
        ? `Saved changes for ${result.value.visitorName}.`
        : `${result.value.visitorName} is on the front desk list.`,
    );
  };

  return (
    <form onSubmit={handleSubmit} noValidate className="mt-6 space-y-5 border border-lake/10 bg-white p-6">
      {editing && (
        <p className="text-[15px] font-semibold text-brass-on-light">Editing {editing.visitorName}</p>
      )}
      <div className="grid gap-5 sm:grid-cols-2">
        <div>
          <label htmlFor="vis-name" className={labelClass}>Visitor name</label>
          <input
            id="vis-name"
            type="text"
            maxLength={100}
            value={values.visitorName}
            onChange={(e) => set({ visitorName: e.target.value })}
            placeholder="Person or company"
            className={`mt-1.5 ${inputClass}`}
          />
        </div>
        <div>
          <label htmlFor="vis-type" className={labelClass}>Type</label>
          <select
            id="vis-type"
            value={values.type}
            onChange={(e) => set({ type: e.target.value as VisitorType })}
            className={`mt-1.5 ${inputClass}`}
          >
            <option value="" disabled>Choose a type</option>
            {VISITOR_TYPES.map((t) => <option key={t} value={t}>{t}</option>)}
          </select>
        </div>
        <div>
          <label htmlFor="vis-start" className={labelClass}>First day</label>
          <input
            id="vis-start"
            type="date"
            value={values.startDate}
            onChange={(e) => set({ startDate: e.target.value })}
            className={`mt-1.5 ${inputClass}`}
          />
        </div>
        <div>
          <label htmlFor="vis-end" className={labelClass}>Last day (leave blank for one day)</label>
          <input
            id="vis-end"
            type="date"
            min={values.startDate || undefined}
            value={values.endDate}
            onChange={(e) => set({ endDate: e.target.value })}
            className={`mt-1.5 ${inputClass}`}
          />
        </div>
      </div>
      <div className="space-y-3">
        <label className={checkboxLabelClass}>
          <input
            type="checkbox"
            className="h-4 w-4 accent-lake"
            checked={values.recurringWeekly}
            onChange={(e) => set({ recurringWeekly: e.target.checked })}
          />
          Every week, on the same weekday as the first day
        </label>
        <label className={checkboxLabelClass}>
          <input
            type="checkbox"
            className="h-4 w-4 accent-lake"
            checked={values.allowEntry}
            onChange={(e) => set({ allowEntry: e.target.checked })}
          />
          The front desk may let them into my residence when I&rsquo;m out
        </label>
      </div>
      <div>
        <label htmlFor="vis-notes" className={labelClass}>Notes for the front desk</label>
        <input
          id="vis-notes"
          type="text"
          maxLength={200}
          value={values.notes}
          onChange={(e) => set({ notes: e.target.value })}
          placeholder="e.g. Arriving around 2 PM, parking in visitor spot"
          className={`mt-1.5 ${inputClass}`}
        />
      </div>
      {error && <ErrorNote>{error}</ErrorNote>}
      {saved && !error && (
        <p role="status" className="flex items-center gap-2 text-[15px] font-semibold text-green-700">
          <CheckCircle2 size={18} /> {saved}
        </p>
      )}
      <div className="flex flex-wrap gap-2">
        <button type="submit" className={primaryButtonClass}>
          {editing ? 'Save changes' : 'Add visitor'}
        </button>
        {editing && (
          <button type="button" onClick={onDoneEditing} className={secondaryButtonClass}>
            Stop editing
          </button>
        )}
      </div>
    </form>
  );
}

function FrontDesk({
  visitors,
  today,
  onCheckIn,
}: {
  visitors: VisitorPass[];
  today: string;
  onCheckIn: (id: string) => void;
}) {
  const [query, setQuery] = useState('');
  const q = query.trim().toLowerCase();
  const expected = visitors
    .filter((p) => visitorExpectedOn(p, today))
    .filter(
      (p) =>
        q === '' ||
        p.visitorName.toLowerCase().includes(q) ||
        p.unit.toLowerCase().includes(q) ||
        p.residentName.toLowerCase().includes(q),
    )
    .sort((a, b) => a.unit.localeCompare(b.unit, undefined, { numeric: true }));
  const total = visitors.filter((p) => visitorExpectedOn(p, today)).length;
  const checkedIn = visitors.filter((p) => visitorExpectedOn(p, today) && p.checkIns[today]).length;

  return (
    <PortalSection
      id="expected-today"
      title="Expected Today"
      intro={`${total} expected across the building · ${checkedIn} checked in.`}
    >
      <div className="mt-6 max-w-xl">
        <label htmlFor="desk-search" className="sr-only">Search by visitor name or unit</label>
        <div className="relative">
          <Search size={16} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-lake/40" aria-hidden="true" />
          <input
            id="desk-search"
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search by visitor name or unit"
            className={`${inputClass} bg-white pl-9`}
          />
        </div>
      </div>
      {expected.length === 0 ? (
        <EmptyNote>{q ? 'No one matches that search.' : 'No visitors expected today.'}</EmptyNote>
      ) : (
        <ul className="mt-6 grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {expected.map((p) => (
            <VisitorCard key={p.id} p={p} showWho today={today}>
              {!p.checkIns[today] && (
                <button
                  type="button"
                  onClick={() => onCheckIn(p.id)}
                  className="mt-4 inline-flex items-center gap-2 bg-green-700 px-4 py-2 text-[12px] font-semibold uppercase tracking-[0.12em] text-white transition hover:bg-green-800"
                >
                  <UserCheck size={14} /> Checked In
                </button>
              )}
            </VisitorCard>
          ))}
        </ul>
      )}
    </PortalSection>
  );
}

export function VisitorsPage() {
  const { user } = useAuth();
  const { visitors, loading, saveVisitor, cancelVisitor, checkInVisitor } = useVisitors();
  const [editing, setEditing] = useState<VisitorPass | null>(null);
  const [saved, setSaved] = useState<string | null>(null);
  const today = todayKey();
  const isStaff = user?.role === 'staff';
  const isBoard = user?.role === 'board';

  const mine = visitors.filter((p) => p.userId === user?.id);
  const expectedToday = mine.filter((p) => visitorExpectedOn(p, today));
  const upcoming = mine.filter(
    (p) => !visitorExpectedOn(p, today) && nextVisitDay(p, addDays(today, 1)) !== null,
  );
  const past = mine
    .filter((p) => !expectedToday.includes(p) && !upcoming.includes(p))
    .sort((a, b) => b.endDate.localeCompare(a.endDate));

  const startEdit = (p: VisitorPass) => {
    setSaved(null);
    setEditing(p);
    document.getElementById('add-visitor')?.scrollIntoView({ behavior: 'smooth' });
  };

  const actions = (p: VisitorPass) => (
    <div className="mt-4 flex flex-wrap gap-4">
      <button type="button" onClick={() => startEdit(p)} className="text-[13px] font-semibold text-brass-on-light hover:text-lake">
        Edit
      </button>
      <button
        type="button"
        onClick={() => {
          if (editing?.id === p.id) setEditing(null);
          cancelVisitor(p.id);
        }}
        className="text-[13px] font-semibold text-red-700 hover:text-red-900"
      >
        Cancel
      </button>
    </div>
  );

  return (
    <>
      <Head>
        <title>Visitors &amp; Vendors | Owner Portal | Lakeside Tower</title>
        <meta name="description" content="Let the Lakeside Tower front desk know who to expect." />
        <meta name="robots" content="noindex, nofollow" />
      </Head>
      <PortalLayout>
        <div className="container-wide py-12">
          <BackLink to="/portal/services" label="Services" />
          <PortalPageHeader
            title="Visitors & Vendors"
            intro="Tell the front desk who to expect: guests, contractors, cleaners and deliveries."
          />
          <RoleNote>
            {isStaff
              ? 'Front desk view: everyone expected today across the building. Search by visitor name or unit and mark each person checked in when they arrive.'
              : isBoard
                ? 'You see and manage only your own visitors. To protect residents’ privacy, board members can’t see other residents’ visitor lists; only the front desk can.'
                : 'You see and manage only your own visitors. The front desk sees them on the day they’re expected.'}
          </RoleNote>

          {loading || !user ? (
            <p className="mt-8 text-lake/40">Loading…</p>
          ) : isStaff ? (
            <FrontDesk visitors={visitors} today={today} onCheckIn={(id) => checkInVisitor(id, today)} />
          ) : (
            <>
              <PortalSection id="add-visitor" title={editing ? 'Edit a Visitor' : 'Add a Visitor'}>
                <VisitorForm
                  key={editing?.id ?? 'new'}
                  user={user}
                  editing={editing}
                  onSave={saveVisitor}
                  onDoneEditing={() => setEditing(null)}
                  saved={saved}
                  onSaved={setSaved}
                />
              </PortalSection>

              <PortalSection id="my-expected-today" title="Expected Today">
                {expectedToday.length === 0 ? (
                  <EmptyNote>No one expected today.</EmptyNote>
                ) : (
                  <ul className="mt-6 grid gap-4 lg:grid-cols-2">
                    {expectedToday.map((p) => (
                      <VisitorCard key={p.id} p={p} showWho={false} today={today}>
                        {actions(p)}
                      </VisitorCard>
                    ))}
                  </ul>
                )}
              </PortalSection>

              <PortalSection id="upcoming" title="Upcoming">
                {upcoming.length === 0 ? (
                  <EmptyNote>No upcoming visitors.</EmptyNote>
                ) : (
                  <ul className="mt-6 grid gap-4 lg:grid-cols-2">
                    {upcoming.map((p) => (
                      <VisitorCard key={p.id} p={p} showWho={false} today={today}>
                        {actions(p)}
                      </VisitorCard>
                    ))}
                  </ul>
                )}
              </PortalSection>

              <PortalSection id="past" title="Past">
                {past.length === 0 ? (
                  <EmptyNote>Nothing here yet.</EmptyNote>
                ) : (
                  <ul className="mt-6 grid gap-4 lg:grid-cols-2">
                    {past.map((p) => (
                      <VisitorCard key={p.id} p={p} showWho={false} today={today} />
                    ))}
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
