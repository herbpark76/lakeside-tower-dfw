import { Link } from 'react-router-dom';
import { FileText, Download } from 'lucide-react';
import { formatDateLong } from '../lib/dates';
import type { Meeting, MeetingType, PortalDocument } from '../data/types';

const FROM_LABEL: Record<MeetingType, string> = {
  'Town Hall': 'From the Town Hall',
  'Board Meeting': 'From the Board Meeting',
  'Annual Meeting': 'From the Annual Meeting',
  Committee: 'From the Committee Meeting',
};

/**
 * One document row. If the document belongs to a meeting, a "From the …" tag
 * links to that meeting's page (hidden on the meeting page itself).
 */
export function DocumentRow({
  doc,
  meeting,
  showMeetingTag = true,
  headingLevel = 'h3',
}: {
  doc: PortalDocument;
  meeting?: Meeting;
  showMeetingTag?: boolean;
  headingLevel?: 'h2' | 'h3';
}) {
  const Heading = headingLevel;
  const meetingTag = showMeetingTag && doc.relatedMeetingId;
  return (
    <li className="flex flex-col gap-4 border border-lake/10 bg-white p-5 break-words sm:flex-row sm:items-center sm:justify-between">
      <div className="flex min-w-0 gap-4">
        <FileText size={22} strokeWidth={1.5} className="mt-1 shrink-0 text-brass-on-light" aria-hidden="true" />
        <div className="min-w-0">
          <Heading className="serif text-xl leading-snug text-lake">{doc.title}</Heading>
          <p className="mt-1 text-[14px] text-lake/60">
            {doc.category} · {formatDateLong(doc.date)} · {doc.fileSizeLabel}
          </p>
          {(doc.isLivingDocument || meetingTag) && (
            <div className="mt-2 flex flex-wrap gap-2">
              {doc.isLivingDocument && (
                <span className="inline-flex items-center rounded-full border border-green-600/20 bg-green-50 px-2.5 py-0.5 text-[12px] font-semibold text-green-700">
                  Living Document
                  {doc.updatedAt && <> · updated {formatDateLong(doc.updatedAt)}</>}
                </span>
              )}
              {meetingTag && (
                <Link
                  to={`/portal/documents/meetings/${doc.relatedMeetingId}`}
                  className="inline-flex items-center rounded-full border border-brass/30 bg-brass/10 px-2.5 py-0.5 text-[12px] font-semibold text-brass-on-light underline-offset-2 transition hover:border-brass hover:underline"
                >
                  {meeting ? FROM_LABEL[meeting.type] : 'From a meeting'}
                </Link>
              )}
            </div>
          )}
        </div>
      </div>
      {/* There are no real files in the demo, so this is clearly a sample, not a dead link. */}
      <button
        type="button"
        disabled
        aria-label={`Download ${doc.title} (sample, no file in demo)`}
        className="inline-flex shrink-0 cursor-not-allowed items-center justify-center gap-2 self-start border border-dashed border-lake/25 px-4 py-2 text-[13px] font-semibold text-lake/50 sm:self-center"
      >
        <Download size={14} strokeWidth={1.75} aria-hidden="true" />
        Sample &ndash; no file in demo
      </button>
    </li>
  );
}
