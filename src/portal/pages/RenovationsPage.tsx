import { useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { Head } from 'vite-react-ssg';
import { CheckCircle2, MessageSquare } from 'lucide-react';
import { PortalLayout } from '../components/PortalLayout';
import { PortalPageHeader, PortalSection, FilterPills } from '../components/PortalUI';
import { BackLink, EmptyNote, ErrorNote, RoleNote, StatusChip } from '../components/ServiceUI';
import {
  checkboxLabelClass,
  inputClass,
  labelClass,
  primaryButtonClass,
  secondaryButtonClass,
} from '../components/formStyles';
import { useAuth, type PortalUser } from '../auth/AuthContext';
import { useRenovations } from '../data/hooks';
import { formatEventDate } from '../utils/format';
import { formatDay, todayKey } from '../utils/serviceRules';
import type { RenovationArea, RenovationRequest, RenovationStatus } from '../data/types';

const AREAS: RenovationArea[] = ['Flooring', 'Kitchen', 'Bath', 'Electrical', 'Plumbing', 'Walls', 'Windows/Doors', 'Other'];

const STATUS: Record<RenovationStatus, { label: string; chip: string }> = {
  submitted: { label: 'Submitted', chip: 'border-lake/15 bg-lake/5 text-lake/70' },
  under_review: { label: 'Under Review', chip: 'border-brass/30 bg-brass/10 text-brass-on-light' },
  more_info: { label: 'More Information Needed', chip: 'border-amber-500/20 bg-amber-50 text-amber-800' },
  approved: { label: 'Approved', chip: 'border-green-600/20 bg-green-50 text-green-700' },
  declined: { label: 'Declined', chip: 'border-red-600/20 bg-red-50 text-red-700' },
};
const STATUS_ORDER: RenovationStatus[] = ['submitted', 'under_review', 'more_info', 'approved', 'declined'];

const FILTERS: { value: RenovationStatus | 'all'; label: string }[] = [
  { value: 'all', label: 'All' },
  ...STATUS_ORDER.map((s) => ({ value: s, label: STATUS[s].label })),
];

function RenovationCard({
  r,
  user,
  showWho,
  canChangeStatus,
  canComment,
  onStatus,
  onComment,
}: {
  r: RenovationRequest;
  user: PortalUser;
  showWho: boolean;
  canChangeStatus: boolean;
  canComment: boolean;
  onStatus: (status: RenovationStatus) => void;
  onComment: (text: string) => void;
}) {
  const [text, setText] = useState('');
  const s = STATUS[r.status];
  return (
    <li className="border border-lake/10 bg-white p-6 break-words">
      <div className="flex flex-wrap items-center gap-2">
        <StatusChip label={s.label} chip={s.chip} />
        {showWho && <span className="text-[14px] font-semibold text-lake/70">{r.residentName}, {r.unit}</span>}
      </div>
      <h3 className="serif mt-3 text-2xl leading-snug text-lake">{r.scope}</h3>
      <dl className="mt-3 grid gap-x-6 gap-y-2 text-[14px] sm:grid-cols-3">
        <div>
          <dt className="font-semibold text-lake/60">Areas</dt>
          <dd className="text-lake">{r.areas.join(', ')}</dd>
        </div>
        <div>
          <dt className="font-semibold text-lake/60">Contractor</dt>
          <dd className="text-lake">{r.contractor}</dd>
        </div>
        <div>
          <dt className="font-semibold text-lake/60">Planned dates</dt>
          <dd className="text-lake">
            {r.startDate === r.endDate ? formatDay(r.startDate) : `${formatDay(r.startDate)} – ${formatDay(r.endDate)}`}
          </dd>
        </div>
      </dl>
      <p className="mt-3 text-[15px] leading-6 text-lake/75">{r.description}</p>
      <p className="mt-2 text-[13px] text-lake/50">Submitted {formatEventDate(r.createdAt)}</p>

      {canChangeStatus && (
        <div className="mt-4 flex flex-wrap items-center gap-2">
          <label htmlFor={`${r.id}-status`} className={labelClass}>Board decision</label>
          <select
            id={`${r.id}-status`}
            value={r.status}
            onChange={(e) => onStatus(e.target.value as RenovationStatus)}
            className="border border-lake/20 bg-white px-3 py-1.5 text-[14px] text-lake focus:border-brass focus:outline-none"
          >
            {STATUS_ORDER.map((st) => <option key={st} value={st}>{STATUS[st].label}</option>)}
          </select>
        </div>
      )}

      <div className="mt-5 border-t border-lake/10 pt-4">
        <h4 className="flex items-center gap-2 text-[15px] font-semibold text-lake">
          <MessageSquare size={15} className="text-brass-on-light" aria-hidden="true" />
          Conversation with the board ({r.comments.length})
        </h4>
        {r.comments.length === 0 ? (
          <p className="mt-2 text-[14px] text-lake/55">No messages yet.</p>
        ) : (
          <ol className="mt-3 space-y-3">
            {r.comments.map((c) => (
              <li
                key={c.id}
                className={`border-l-2 pl-3 ${c.authorRole === 'board' ? 'border-brass/60' : 'border-lake/30'}`}
              >
                <p className="text-[13px] font-semibold text-lake/70">
                  {c.authorName} · {c.authorRole === 'board' ? 'Board' : 'Owner'} · {formatEventDate(c.createdAt)}
                </p>
                <p className="mt-0.5 text-[15px] leading-6 text-lake/85">{c.text}</p>
              </li>
            ))}
          </ol>
        )}
        {canComment && (
          <form
            className="mt-4 flex flex-col gap-2 sm:flex-row"
            onSubmit={(e) => {
              e.preventDefault();
              if (!text.trim()) return;
              onComment(text);
              setText('');
            }}
          >
            <label htmlFor={`${r.id}-comment`} className="sr-only">
              {user.role === 'board' ? 'Message to the owner' : 'Message to the board'}
            </label>
            <input
              id={`${r.id}-comment`}
              type="text"
              maxLength={600}
              value={text}
              onChange={(e) => setText(e.target.value)}
              placeholder={user.role === 'board' ? 'Message to the owner' : 'Reply to the board'}
              className={`min-w-0 flex-1 ${inputClass}`}
            />
            <button type="submit" className={secondaryButtonClass}>Send</button>
          </form>
        )}
      </div>
    </li>
  );
}

function RequestForm({ user, onCreate }: { user: PortalUser; onCreate: ReturnType<typeof useRenovations>['createRenovation'] }) {
  const [scope, setScope] = useState('');
  const [areas, setAreas] = useState<RenovationArea[]>([]);
  const [contractor, setContractor] = useState('');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [description, setDescription] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);

  const toggleArea = (a: RenovationArea) =>
    setAreas((list) => (list.includes(a) ? list.filter((x) => x !== a) : [...list, a]));

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const result = await onCreate({
      scope,
      areas: AREAS.filter((a) => areas.includes(a)),
      contractor,
      startDate,
      endDate,
      description,
      userId: user.id,
      residentName: user.displayName,
      unit: user.unit,
    });
    if (!result.ok) {
      setError(result.error);
      return;
    }
    setError(null);
    setDone(true);
    setScope('');
    setAreas([]);
    setContractor('');
    setStartDate('');
    setEndDate('');
    setDescription('');
  };

  if (done) {
    return (
      <div role="status" className="mt-6 border border-green-600/20 bg-green-50 p-6">
        <p className="flex items-center gap-2 text-[16px] font-semibold text-green-800">
          <CheckCircle2 size={18} /> Request submitted to the board.
        </p>
        <p className="mt-2 text-[15px] leading-6 text-lake/70">
          It&rsquo;s listed below as &ldquo;Submitted.&rdquo; The board may ask questions in the conversation on your
          request. Please don&rsquo;t start work until it&rsquo;s approved.
        </p>
        <button type="button" onClick={() => setDone(false)} className={`mt-4 ${secondaryButtonClass}`}>
          Submit another request
        </button>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="mt-6 space-y-5 border border-lake/10 bg-white p-6">
      <div>
        <label htmlFor="reno-scope" className={labelClass}>Summary of the work</label>
        <input id="reno-scope" type="text" maxLength={140} value={scope} onChange={(e) => setScope(e.target.value)} placeholder="e.g. Replace kitchen counters and backsplash" className={`mt-1.5 ${inputClass}`} />
      </div>
      <fieldset>
        <legend className={labelClass}>Areas affected</legend>
        <div className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-4">
          {AREAS.map((a) => (
            <label key={a} className={checkboxLabelClass}>
              <input type="checkbox" className="h-4 w-4 accent-lake" checked={areas.includes(a)} onChange={() => toggleArea(a)} />
              {a}
            </label>
          ))}
        </div>
      </fieldset>
      <div className="grid gap-5 sm:grid-cols-3">
        <div>
          <label htmlFor="reno-contractor" className={labelClass}>Contractor name</label>
          <input id="reno-contractor" type="text" maxLength={100} value={contractor} onChange={(e) => setContractor(e.target.value)} className={`mt-1.5 ${inputClass}`} />
        </div>
        <div>
          <label htmlFor="reno-start" className={labelClass}>Planned start</label>
          <input id="reno-start" type="date" min={todayKey()} value={startDate} onChange={(e) => setStartDate(e.target.value)} className={`mt-1.5 ${inputClass}`} />
        </div>
        <div>
          <label htmlFor="reno-end" className={labelClass}>Planned end</label>
          <input id="reno-end" type="date" min={startDate || todayKey()} value={endDate} onChange={(e) => setEndDate(e.target.value)} className={`mt-1.5 ${inputClass}`} />
        </div>
      </div>
      <div>
        <label htmlFor="reno-description" className={labelClass}>Description</label>
        <textarea id="reno-description" rows={5} maxLength={2000} value={description} onChange={(e) => setDescription(e.target.value)} placeholder="What will change, materials, any plumbing, electrical or wall work, noise expected" className={`mt-1.5 ${inputClass}`} />
      </div>
      {error && <ErrorNote>{error}</ErrorNote>}
      <button type="submit" className={primaryButtonClass}>Submit for review</button>
    </form>
  );
}

export function RenovationsPage() {
  const { user } = useAuth();
  const { renovations, loading, createRenovation, updateRenovationStatus, addComment } = useRenovations();
  const [filter, setFilter] = useState<RenovationStatus | 'all'>('all');
  const isBoard = user?.role === 'board';
  const isStaff = user?.role === 'staff';

  const mine = renovations.filter((r) => r.userId === user?.id);
  const all = renovations.filter((r) => filter === 'all' || r.status === filter);
  const approved = renovations
    .filter((r) => r.status === 'approved' && r.endDate >= todayKey())
    .sort((a, b) => a.startDate.localeCompare(b.startDate));

  const cardFor = (r: RenovationRequest, opts: { showWho: boolean }) =>
    user && (
      <RenovationCard
        key={r.id}
        r={r}
        user={user}
        showWho={opts.showWho}
        canChangeStatus={isBoard}
        canComment={isBoard || r.userId === user.id}
        onStatus={(status) => updateRenovationStatus(r.id, status)}
        onComment={(text) =>
          addComment(r.id, {
            authorName: user.displayName,
            authorRole: isBoard ? 'board' : 'owner',
            text,
          })
        }
      />
    );

  return (
    <>
      <Head>
        <title>Renovation Requests | Owner Portal | Lakeside Tower</title>
        <meta name="description" content="Ask the Lakeside Tower board to review planned work in your residence." />
        <meta name="robots" content="noindex, nofollow" />
      </Head>
      <PortalLayout>
        <div className="container-wide py-12">
          <BackLink to="/portal/services" label="Services" />
          <PortalPageHeader
            title="Renovation Requests"
            intro="Ask the board to review planned work in your residence before it starts."
          />
          <RoleNote>
            {isBoard
              ? 'You see every request. Change a request’s status and use the conversation to ask the owner questions. You can also submit a request for your own unit.'
              : isStaff
                ? 'You see every request, read-only, so you know what work is coming and when. The board makes the decisions.'
                : 'You see only your own requests. The board reviews each one and may ask questions in the conversation.'}
          </RoleNote>

          {loading || !user ? (
            <p className="mt-8 text-lake/40">Loading…</p>
          ) : (
            <>
              {isStaff && (
                <PortalSection id="approved-work" title="Approved Work, Upcoming" intro="Approved requests that haven't finished yet.">
                  {approved.length === 0 ? (
                    <EmptyNote>No approved work coming up.</EmptyNote>
                  ) : (
                    <ul className="mt-6 space-y-4">{approved.map((r) => cardFor(r, { showWho: true }))}</ul>
                  )}
                </PortalSection>
              )}

              {!isStaff && (
                <>
                  <PortalSection id="request" title="Submit a Request">
                    <p className="mt-3 text-[15px] leading-6 text-lake/70">
                      This is the online version of the{' '}
                      <Link to="/portal/documents?category=Forms" className="font-semibold text-brass-on-light underline-offset-2 hover:underline">
                        Architectural review request form
                      </Link>{' '}
                      in Documents. Use either one.
                    </p>
                    <RequestForm user={user} onCreate={createRenovation} />
                  </PortalSection>

                  <PortalSection id="my-requests" title="My Requests">
                    {mine.length === 0 ? (
                      <EmptyNote>You haven&rsquo;t submitted any requests.</EmptyNote>
                    ) : (
                      <ul className="mt-6 space-y-4">{mine.map((r) => cardFor(r, { showWho: false }))}</ul>
                    )}
                  </PortalSection>
                </>
              )}

              {(isBoard || isStaff) && (
                <PortalSection id="all-requests" title="All Requests">
                  <FilterPills label="Filter by status" options={FILTERS} value={filter} onChange={setFilter} />
                  {all.length === 0 ? (
                    <EmptyNote>No requests with this status.</EmptyNote>
                  ) : (
                    <ul className="mt-6 space-y-4">{all.map((r) => cardFor(r, { showWho: true }))}</ul>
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
