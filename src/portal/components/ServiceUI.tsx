import { useState, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, Calendar, ChevronDown, Download, ExternalLink, Info } from 'lucide-react';
import { labelClass, inputClass } from './formStyles';
import { downloadICS, getGoogleCalendarUrl, type CalendarItem } from '../utils/calendarUtils';

/** Small rounded status label. `chip` holds the color classes. */
export function StatusChip({ label, chip }: { label: string; chip: string }) {
  return (
    <span
      className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-[12px] font-semibold ${chip}`}
    >
      {label}
    </span>
  );
}

/** "← Services" style link back to a parent page. */
export function BackLink({ to, label }: { to: string; label: string }) {
  return (
    <Link
      to={to}
      className="mb-6 inline-flex items-center gap-1.5 text-[13px] font-semibold text-brass-on-light transition hover:text-lake"
    >
      <ArrowLeft size={14} />
      {label}
    </Link>
  );
}

/** Plain note at the top of a page saying what the signed-in role can see and do. */
export function RoleNote({ children }: { children: ReactNode }) {
  return (
    <div className="mt-6 flex gap-3 border border-lake/10 bg-white p-4 break-words">
      <Info size={18} strokeWidth={1.75} className="mt-0.5 shrink-0 text-brass-on-light" aria-hidden="true" />
      <p className="text-[15px] leading-6 text-lake/70">{children}</p>
    </div>
  );
}

/** Dashed box for "nothing here yet". */
export function EmptyNote({ children }: { children: ReactNode }) {
  return (
    <p className="mt-6 border border-dashed border-lake/20 p-6 text-[15px] text-lake/60">{children}</p>
  );
}

/** Red message for a refused action (e.g. a slot that's taken). */
export function ErrorNote({ children }: { children: ReactNode }) {
  return (
    <p role="alert" className="border border-red-600/20 bg-red-50 p-3 text-[14px] font-semibold leading-6 text-red-800">
      {children}
    </p>
  );
}

/** Small "Sample — board to confirm" pill for demo rules and details. */
export function SamplePill() {
  return (
    <span className="inline-flex max-w-full items-center rounded-full border border-brass px-2.5 py-0.5 text-[11px] font-semibold uppercase tracking-[0.12em] text-brass-on-light">
      Sample — board to confirm
    </span>
  );
}

export interface DecisionOption {
  status: string;
  label: string;
  tone: 'approve' | 'decline' | 'neutral';
}

const TONE: Record<DecisionOption['tone'], string> = {
  approve: 'bg-green-700 text-white hover:bg-green-800',
  decline: 'border border-red-600/40 text-red-700 hover:bg-red-50',
  neutral: 'border border-lake/20 text-lake/70 hover:border-brass hover:text-lake',
};

/**
 * Staff decision box: an optional note to the owner and one button per action.
 * `onDecide` returns an error message if the action was refused.
 */
export function DecisionPanel({
  id,
  options,
  onDecide,
}: {
  id: string;
  options: DecisionOption[];
  onDecide: (status: string, note: string) => Promise<string | null>;
}) {
  const [note, setNote] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const decide = async (status: string) => {
    setBusy(true);
    const err = await onDecide(status, note.trim());
    setBusy(false);
    setError(err);
    if (!err) setNote('');
  };

  return (
    <div className="mt-4 space-y-3 border-t border-lake/10 pt-4">
      <div>
        <label htmlFor={`${id}-note`} className={labelClass}>
          Note to the owner (optional)
        </label>
        <input
          id={`${id}-note`}
          type="text"
          value={note}
          maxLength={200}
          onChange={(e) => setNote(e.target.value)}
          className={`mt-1.5 bg-white ${inputClass}`}
        />
      </div>
      {error && <ErrorNote>{error}</ErrorNote>}
      <div className="flex flex-wrap gap-2">
        {options.map((o) => (
          <button
            key={o.status}
            type="button"
            disabled={busy}
            onClick={() => decide(o.status)}
            className={`px-4 py-2 text-[12px] font-semibold uppercase tracking-[0.12em] transition disabled:opacity-50 ${TONE[o.tone]}`}
          >
            {o.label}
          </button>
        ))}
      </div>
    </div>
  );
}

/** "Add to Calendar" menu: .ics download or Google Calendar (same as Events). */
export function AddToCalendar({ item }: { item: CalendarItem }) {
  const [open, setOpen] = useState(false);
  return (
    <div className="relative">
      <button
        type="button"
        onClick={() => setOpen((s) => !s)}
        aria-expanded={open}
        className="inline-flex items-center gap-2 border border-lake/20 bg-white px-4 py-2 text-[12px] font-semibold uppercase tracking-wider text-lake transition hover:border-brass"
      >
        <Calendar size={14} />
        Add to Calendar
        <ChevronDown size={14} />
      </button>
      {open && (
        <div className="absolute z-10 mt-2 min-w-[220px] border border-lake/10 bg-white py-1 shadow-lg">
          <button
            type="button"
            onClick={() => {
              downloadICS(item);
              setOpen(false);
            }}
            className="flex w-full items-center gap-2 px-4 py-2 text-[13px] text-lake hover:bg-cream"
          >
            <Download size={14} /> Download .ics file
          </button>
          <a
            href={getGoogleCalendarUrl(item)}
            target="_blank"
            rel="noopener noreferrer"
            onClick={() => setOpen(false)}
            className="flex w-full items-center gap-2 px-4 py-2 text-[13px] text-lake hover:bg-cream"
          >
            <ExternalLink size={14} /> Google Calendar
          </a>
        </div>
      )}
    </div>
  );
}
