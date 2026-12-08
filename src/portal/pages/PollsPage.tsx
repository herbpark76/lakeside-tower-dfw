import { useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Head } from 'vite-react-ssg';
import { ArrowRight, Plus, X } from 'lucide-react';
import { PortalLayout } from '../components/PortalLayout';
import { PortalPageHeader, PortalSection } from '../components/PortalUI';
import { BackLink, EmptyNote, ErrorNote, RoleNote, StatusChip } from '../components/ServiceUI';
import { PollInformalNote } from '../components/PollInformalNote';
import {
  checkboxLabelClass,
  inputClass,
  labelClass,
  primaryButtonClass,
  secondaryButtonClass,
} from '../components/formStyles';
import { useAuth, type PortalUser } from '../auth/AuthContext';
import { usePollResponsesFor, usePolls } from '../data/hooks';
import { formatDateTimeInTZ, toChicagoISO } from '../lib/dates';
import { isPollOpen, TOTAL_UNITS } from '../utils/pollRules';
import { addDays, todayKey } from '../utils/serviceRules';
import type { Poll, PollResponse } from '../data/types';

function PollCard({ poll, responses, myUnit }: { poll: Poll; responses: PollResponse[]; myUnit: string }) {
  const open = isPollOpen(poll);
  const mine = myUnit ? responses.find((r) => r.unit === myUnit) : undefined;
  return (
    <li>
      <Link
        to={`/portal/announcements/polls/${poll.id}`}
        className="flex h-full flex-col border border-lake/10 bg-white p-5 break-words transition hover:border-brass"
      >
        <span className="flex flex-wrap items-center gap-2">
          <StatusChip
            label={open ? 'Open' : 'Closed'}
            chip={open ? 'border-green-600/20 bg-green-50 text-green-700' : 'border-lake/15 bg-lake/5 text-lake/60'}
          />
          {myUnit && open && (
            <StatusChip
              label={mine ? 'Your unit answered' : 'Not answered yet'}
              chip={mine ? 'border-lake/15 bg-lake/5 text-lake/70' : 'border-amber-500/20 bg-amber-50 text-amber-700'}
            />
          )}
        </span>
        <span className="serif mt-3 block text-xl leading-snug text-lake">{poll.question}</span>
        <span className="mt-1 block text-[14px] text-lake/60">
          {open ? 'Closes' : 'Closed'} {formatDateTimeInTZ(poll.closesAt)}
        </span>
        <span className="mt-auto flex items-center justify-between gap-2 pt-4 text-[13px] font-semibold">
          <span className="text-lake/60">
            {responses.length} of {TOTAL_UNITS} units answered
          </span>
          <span className="inline-flex items-center gap-1 text-brass-on-light">
            {open && myUnit ? (mine ? 'Change answer' : 'Answer') : 'View'} <ArrowRight size={14} />
          </span>
        </span>
      </Link>
    </li>
  );
}

function NewPollForm({
  user,
  onCreate,
  onCancel,
}: {
  user: PortalUser;
  onCreate: ReturnType<typeof usePolls>['createPoll'];
  onCancel: () => void;
}) {
  const navigate = useNavigate();
  const [question, setQuestion] = useState('');
  const [description, setDescription] = useState('');
  const [choices, setChoices] = useState(['', '']);
  const [closeDate, setCloseDate] = useState(addDays(todayKey(), 7));
  const [showResults, setShowResults] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const result = await onCreate({
      question,
      description,
      choices: choices.map((label, i) => ({ id: `c${i + 1}`, label })),
      closesAt: closeDate ? toChicagoISO(closeDate, '23:59') : '',
      showResultsBeforeClose: showResults,
      createdBy: user.displayName,
    });
    if (!result.ok) {
      setError(result.error);
      return;
    }
    navigate(`/portal/announcements/polls/${result.value.id}`);
  };

  return (
    <form onSubmit={handleSubmit} noValidate className="mt-6 space-y-5 border border-lake/10 bg-white p-6">
      <div>
        <label htmlFor="poll-question" className={labelClass}>Question</label>
        <input id="poll-question" type="text" maxLength={160} value={question} onChange={(e) => setQuestion(e.target.value)} className={`mt-1.5 ${inputClass}`} />
      </div>
      <div>
        <label htmlFor="poll-description" className={labelClass}>Description (optional)</label>
        <textarea id="poll-description" rows={3} maxLength={600} value={description} onChange={(e) => setDescription(e.target.value)} className={`mt-1.5 ${inputClass}`} />
      </div>
      <fieldset>
        <legend className={labelClass}>Choices (2 to 6)</legend>
        <ol className="mt-1.5 space-y-2">
          {choices.map((c, i) => (
            <li key={i} className="flex items-center gap-2">
              <label htmlFor={`poll-choice-${i}`} className="sr-only">Choice {i + 1}</label>
              <input
                id={`poll-choice-${i}`}
                type="text"
                maxLength={80}
                value={c}
                placeholder={`Choice ${i + 1}`}
                onChange={(e) => setChoices((list) => list.map((x, j) => (j === i ? e.target.value : x)))}
                className={`min-w-0 flex-1 ${inputClass}`}
              />
              {choices.length > 2 && (
                <button
                  type="button"
                  onClick={() => setChoices((list) => list.filter((_, j) => j !== i))}
                  aria-label={`Remove choice ${i + 1}`}
                  className="text-lake/50 hover:text-red-700"
                >
                  <X size={16} />
                </button>
              )}
            </li>
          ))}
        </ol>
        {choices.length < 6 && (
          <button
            type="button"
            onClick={() => setChoices((list) => [...list, ''])}
            className="mt-2 inline-flex items-center gap-1.5 text-[13px] font-semibold text-brass-on-light hover:text-lake"
          >
            <Plus size={14} /> Add a choice
          </button>
        )}
      </fieldset>
      <div className="grid gap-5 sm:grid-cols-2">
        <div>
          <label htmlFor="poll-close" className={labelClass}>Closes at the end of</label>
          <input id="poll-close" type="date" min={todayKey()} value={closeDate} onChange={(e) => setCloseDate(e.target.value)} className={`mt-1.5 ${inputClass}`} />
        </div>
        <div className="flex items-end pb-2">
          <label className={checkboxLabelClass}>
            <input type="checkbox" className="h-4 w-4 accent-lake" checked={showResults} onChange={(e) => setShowResults(e.target.checked)} />
            Owners can see results before it closes
          </label>
        </div>
      </div>
      {error && <ErrorNote>{error}</ErrorNote>}
      <div className="flex flex-wrap gap-2">
        <button type="submit" className={primaryButtonClass}>Create poll</button>
        <button type="button" onClick={onCancel} className={secondaryButtonClass}>Cancel</button>
      </div>
    </form>
  );
}

export function PollsPage() {
  const { user } = useAuth();
  const { polls, loading, createPoll } = usePolls();
  const responses = usePollResponsesFor(polls.map((p) => p.id));
  const [creating, setCreating] = useState(false);
  const canCreate = user?.role === 'board' || user?.role === 'staff';
  // Staff have no unit, so they don't answer polls.
  const myUnit = user?.role === 'staff' ? '' : user?.unit ?? '';

  const open = polls.filter((p) => isPollOpen(p));
  const closed = polls.filter((p) => !isPollOpen(p)).reverse();

  return (
    <>
      <Head>
        <title>Polls | Owner Portal | Lakeside Tower</title>
        <meta name="description" content="Informal owner polls at Lakeside Tower." />
        <meta name="robots" content="noindex, nofollow" />
      </Head>
      <PortalLayout>
        <div className="container-wide py-12">
          <BackLink to="/portal/announcements" label="Announcements" />
          <PortalPageHeader title="Polls" intro="Quick questions from the board and staff. One answer per unit." />
          <PollInformalNote />
          <RoleNote>
            {user?.role === 'staff'
              ? 'You can create polls and always see results. Staff don’t answer polls, since answers are one per unit.'
              : user?.role === 'board'
                ? 'You can create polls, see results at any time, and answer for your own unit.'
                : 'Anyone in your unit can answer or change your unit’s answer until the poll closes. Some polls show results only after they close.'}
          </RoleNote>

          {canCreate && user && (
            creating ? (
              <PortalSection id="new-poll" title="New Poll">
                <NewPollForm user={user} onCreate={createPoll} onCancel={() => setCreating(false)} />
              </PortalSection>
            ) : (
              <button type="button" onClick={() => setCreating(true)} className={`mt-6 inline-flex items-center gap-2 ${primaryButtonClass}`}>
                <Plus size={15} /> New Poll
              </button>
            )
          )}

          {loading ? (
            <p className="mt-8 text-lake/40">Loading…</p>
          ) : (
            <>
              <PortalSection id="open-polls" title="Open">
                {open.length === 0 ? (
                  <EmptyNote>No open polls right now.</EmptyNote>
                ) : (
                  <ul className="mt-6 grid gap-4 md:grid-cols-2 lg:grid-cols-3">
                    {open.map((p) => <PollCard key={p.id} poll={p} responses={responses[p.id] ?? []} myUnit={myUnit} />)}
                  </ul>
                )}
              </PortalSection>
              <PortalSection id="closed-polls" title="Closed">
                {closed.length === 0 ? (
                  <EmptyNote>No closed polls yet.</EmptyNote>
                ) : (
                  <ul className="mt-6 grid gap-4 md:grid-cols-2 lg:grid-cols-3">
                    {closed.map((p) => <PollCard key={p.id} poll={p} responses={responses[p.id] ?? []} myUnit={myUnit} />)}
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
