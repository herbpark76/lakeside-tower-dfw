import { useState, type FormEvent } from 'react';
import { useParams } from 'react-router-dom';
import { Head } from 'vite-react-ssg';
import { CheckCircle2, Lock } from 'lucide-react';
import { PortalLayout } from '../components/PortalLayout';
import { PortalSection } from '../components/PortalUI';
import { BackLink, ErrorNote, StatusChip } from '../components/ServiceUI';
import { PollInformalNote } from '../components/PollInformalNote';
import { primaryButtonClass } from '../components/formStyles';
import { useAuth } from '../auth/AuthContext';
import { usePoll } from '../data/hooks';
import { formatDateTimeInTZ } from '../lib/dates';
import { canSeeResults, isPollOpen, tallyPoll, TOTAL_UNITS } from '../utils/pollRules';
import type { Poll, PollResponse } from '../data/types';

function Results({ poll, responses, myChoice }: { poll: Poll; responses: PollResponse[]; myChoice?: string }) {
  const { tallies, total } = tallyPoll(poll, responses);
  const top = Math.max(0, ...tallies.map((t) => t.count));
  return (
    <>
      <p className="mt-3 text-[15px] text-lake/70">
        <strong className="text-lake">{total} of {TOTAL_UNITS} units</strong> responded
        {TOTAL_UNITS ? ` (${Math.round((total / TOTAL_UNITS) * 100)}%)` : ''}.
      </p>
      <ul className="mt-6 space-y-4">
        {tallies.map((t) => (
          <li key={t.choiceId} className="break-words">
            <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
              <span className="text-[15px] font-semibold text-lake">
                {t.label}
                {myChoice === t.choiceId && <span className="ml-2 text-[13px] font-semibold text-brass-on-light">Your unit</span>}
              </span>
              <span className="text-[14px] text-lake/70">
                {t.count} {t.count === 1 ? 'unit' : 'units'} · {t.percent}%
              </span>
            </div>
            <div
              className="mt-1.5 h-3 w-full overflow-hidden rounded-full bg-lake/10"
              role="img"
              aria-label={`${t.label}: ${t.count} units, ${t.percent} percent`}
            >
              <div
                className={`h-full rounded-full ${t.count === top && top > 0 ? 'bg-lake' : 'bg-lake/45'}`}
                style={{ width: `${t.percent}%` }}
              />
            </div>
          </li>
        ))}
      </ul>
    </>
  );
}

function AnswerForm({
  poll,
  current,
  onSubmit,
}: {
  poll: Poll;
  current?: PollResponse;
  onSubmit: (choiceId: string) => Promise<string | null>;
}) {
  const [choice, setChoice] = useState(current?.choiceId ?? '');
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!choice) {
      setError('Please choose an answer.');
      return;
    }
    const err = await onSubmit(choice);
    setError(err);
    setSaved(!err);
  };

  return (
    <form onSubmit={handleSubmit} className="mt-6 space-y-4">
      <fieldset>
        <legend className="sr-only">{poll.question}</legend>
        <div className="space-y-2">
          {poll.choices.map((c) => (
            <label
              key={c.id}
              className={`flex cursor-pointer items-start gap-3 border bg-white p-4 break-words transition ${
                choice === c.id ? 'border-brass ring-1 ring-brass/40' : 'border-lake/10 hover:border-brass/60'
              }`}
            >
              <input
                type="radio"
                name="poll-choice"
                value={c.id}
                checked={choice === c.id}
                onChange={() => {
                  setChoice(c.id);
                  setSaved(false);
                }}
                className="mt-1 h-4 w-4 accent-lake"
              />
              <span className="text-[16px] text-lake">{c.label}</span>
            </label>
          ))}
        </div>
      </fieldset>
      {error && <ErrorNote>{error}</ErrorNote>}
      {saved && (
        <p role="status" className="flex items-center gap-2 text-[15px] font-semibold text-green-700">
          <CheckCircle2 size={18} /> Your unit&rsquo;s answer is saved. You can change it until the poll closes.
        </p>
      )}
      <button type="submit" className={primaryButtonClass}>
        {current ? 'Change answer' : 'Submit answer'}
      </button>
    </form>
  );
}

export function PollDetailPage() {
  const { id } = useParams();
  const { user } = useAuth();
  const { poll, responses, loading, submitResponse } = usePoll(id);
  const myUnit = user && user.role !== 'staff' ? user.unit : '';
  const mine = myUnit ? responses.find((r) => r.unit === myUnit) : undefined;

  return (
    <>
      <Head>
        <title>{poll ? poll.question : 'Poll'} | Owner Portal | Lakeside Tower</title>
        <meta name="robots" content="noindex, nofollow" />
      </Head>
      <PortalLayout>
        <div className="container-wide py-12">
          <BackLink to="/portal/announcements/polls" label="Polls" />
          {loading ? (
            <p className="text-lake/40">Loading…</p>
          ) : !poll ? (
            <>
              <h1 className="display-4 serif text-lake">Poll not found</h1>
              <p className="body-text mt-4 text-lake/60">It may have been removed. Go back to Polls to find it.</p>
            </>
          ) : (
            (() => {
              const open = isPollOpen(poll);
              const showResults = canSeeResults(poll, user?.role);
              return (
                <>
                  <div className="flex flex-wrap items-center gap-2">
                    <StatusChip
                      label={open ? 'Open' : 'Closed'}
                      chip={open ? 'border-green-600/20 bg-green-50 text-green-700' : 'border-lake/15 bg-lake/5 text-lake/60'}
                    />
                    <span className="text-[14px] text-lake/60">
                      {open ? 'Closes' : 'Closed'} {formatDateTimeInTZ(poll.closesAt)} · Asked by {poll.createdBy}
                    </span>
                  </div>
                  <h1 className="display-4 serif mt-4 break-words text-lake">{poll.question}</h1>
                  {poll.description && <p className="body-text mt-4 break-words text-lake/70">{poll.description}</p>}
                  <PollInformalNote />

                  <PortalSection id="your-answer" title={myUnit ? `Your Unit's Answer (${myUnit})` : 'Answers'}>
                    {!myUnit ? (
                      <p className="mt-4 text-[15px] text-lake/70">
                        Staff don&rsquo;t answer polls. Each unit gets one answer, given by an owner.
                      </p>
                    ) : (
                      <>
                        {mine && (
                          <p className="mt-4 text-[15px] text-lake/70">
                            Answered by {mine.answeredBy} on {formatDateTimeInTZ(mine.respondedAt)}:{' '}
                            <strong className="text-lake">{poll.choices.find((c) => c.id === mine.choiceId)?.label}</strong>.
                            {open && ' Anyone in your unit can change it until the poll closes.'}
                          </p>
                        )}
                        {open ? (
                          <AnswerForm
                            key={mine?.choiceId ?? 'none'}
                            poll={poll}
                            current={mine}
                            onSubmit={async (choiceId) => {
                              const result = await submitResponse(myUnit, choiceId, user?.displayName ?? '');
                              return result.ok ? null : result.error;
                            }}
                          />
                        ) : (
                          !mine && <p className="mt-4 text-[15px] text-lake/70">Your unit didn&rsquo;t answer this poll.</p>
                        )}
                      </>
                    )}
                  </PortalSection>

                  <PortalSection id="results" title="Results">
                    {showResults ? (
                      <>
                        {open && !poll.showResultsBeforeClose && (
                          <p className="mt-3 inline-flex items-center gap-1.5 text-[14px] font-semibold text-amber-800">
                            <Lock size={14} /> Owners can&rsquo;t see these results until the poll closes.
                          </p>
                        )}
                        <Results poll={poll} responses={responses} myChoice={mine?.choiceId} />
                      </>
                    ) : (
                      <p className="mt-4 border border-dashed border-lake/20 p-6 text-[15px] text-lake/70">
                        Results will be shown when the poll closes on {formatDateTimeInTZ(poll.closesAt)}.
                        {' '}{responses.length} of {TOTAL_UNITS} units have answered so far.
                      </p>
                    )}
                  </PortalSection>
                </>
              );
            })()
          )}
        </div>
      </PortalLayout>
    </>
  );
}
