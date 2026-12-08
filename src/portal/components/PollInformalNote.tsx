import { Scale } from 'lucide-react';

/** Shown on every poll page: polls are not official votes. */
export function PollInformalNote() {
  return (
    <div className="mt-6 flex gap-3 border border-amber-500/30 bg-amber-50 p-4 break-words">
      <Scale size={18} strokeWidth={1.75} className="mt-0.5 shrink-0 text-amber-800" aria-hidden="true" />
      <p className="text-[15px] leading-6 text-lake/80">
        <strong className="text-amber-900">Polls are informal.</strong> They help the board and staff hear
        what owners think. They are not official association votes, and the results don&rsquo;t bind the
        association.
      </p>
    </div>
  );
}
