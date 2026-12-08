import { useState } from 'react';
import { useParams } from 'react-router-dom';
import { Head } from 'vite-react-ssg';
import { marked } from 'marked';
import { CheckCircle2, Clock, MapPin, Pencil } from 'lucide-react';
import { PortalLayout } from '../components/PortalLayout';
import { PortalSection } from '../components/PortalUI';
import { AddToCalendar, BackLink, EmptyNote } from '../components/ServiceUI';
import { DocumentRow } from '../components/DocumentRow';
import { inputClass, primaryButtonClass, secondaryButtonClass } from '../components/formStyles';
import { useAuth } from '../auth/AuthContext';
import { useDocuments, useMeeting } from '../data/hooks';
import { formatEventRange, parseInstant } from '../lib/dates';

/** Markdown text with an inline editor for board and staff. */
function EditableText({
  id,
  label,
  value,
  canEdit,
  emptyText,
  onSave,
}: {
  id: string;
  label: string;
  value: string;
  canEdit: boolean;
  emptyText: string;
  onSave: (text: string) => Promise<unknown>;
}) {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(value);
  const [saved, setSaved] = useState(false);

  if (editing) {
    return (
      <div className="mt-6 space-y-3">
        <label htmlFor={id} className="text-[13px] font-semibold text-lake/70">
          {label} (one item per line, or Markdown)
        </label>
        <textarea
          id={id}
          rows={8}
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          className={`font-mono text-[13px] ${inputClass} bg-white`}
        />
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={async () => {
              await onSave(draft.trim());
              setEditing(false);
              setSaved(true);
            }}
            className={primaryButtonClass}
          >
            Save
          </button>
          <button type="button" onClick={() => setEditing(false)} className={secondaryButtonClass}>
            Cancel
          </button>
        </div>
      </div>
    );
  }

  return (
    <>
      {value ? (
        <div
          className="journal-body mt-6 break-words [&_ol]:list-decimal [&_ol]:space-y-1 [&_ol]:pl-6 [&_ul]:list-disc [&_ul]:space-y-1 [&_ul]:pl-6"
          // Agenda and recap are written by board/staff in this demo and kept in this browser.
          // A real backend should sanitize this HTML before showing it.
          dangerouslySetInnerHTML={{ __html: marked.parse(value, { async: false }) as string }}
        />
      ) : (
        <EmptyNote>{emptyText}</EmptyNote>
      )}
      {saved && (
        <p role="status" className="mt-3 flex items-center gap-1.5 text-[14px] font-semibold text-green-700">
          <CheckCircle2 size={16} /> Saved. Everyone signed in now sees this.
        </p>
      )}
      {canEdit && (
        <button
          type="button"
          onClick={() => {
            setDraft(value);
            setSaved(false);
            setEditing(true);
          }}
          className="mt-4 inline-flex items-center gap-1.5 text-[13px] font-semibold text-brass-on-light transition hover:text-lake"
        >
          <Pencil size={14} /> {value ? `Edit ${label.toLowerCase()}` : `Add ${label.toLowerCase()}`}
        </button>
      )}
    </>
  );
}

export function MeetingDetailPage() {
  const { id } = useParams();
  const { user } = useAuth();
  const { meeting, loading, updateMeeting } = useMeeting(id);
  const { documents } = useDocuments();
  const canEdit = user?.role === 'staff' || user?.role === 'board';

  const docs = documents.filter((d) => d.relatedMeetingId === id);
  const isUpcoming = meeting
    ? parseInstant(meeting.endsAt ?? meeting.startsAt).getTime() >= Date.now()
    : false;

  return (
    <>
      <Head>
        <title>{meeting ? `${meeting.title} | Meetings` : 'Meeting'} | Owner Portal | Lakeside Tower</title>
        <meta name="robots" content="noindex, nofollow" />
      </Head>
      <PortalLayout>
        <div className="container-wide py-12">
          <BackLink to="/portal/documents/meetings" label="Meetings" />
          {loading ? (
            <p className="text-lake/40">Loading…</p>
          ) : !meeting ? (
            <>
              <h1 className="display-4 serif text-lake">Meeting not found</h1>
              <p className="body-text mt-4 text-lake/60">
                This meeting may have been removed. Go back to the list of meetings to find it.
              </p>
            </>
          ) : (
            <>
              <p className="eyebrow text-brass-on-light">
                {meeting.type} · {isUpcoming ? 'Upcoming' : 'Past'}
              </p>
              <h1 className="display-4 serif mt-4 break-words text-lake">{meeting.title}</h1>
              <div className="mt-5 space-y-1.5 text-[16px] text-lake/75">
                <p className="flex items-start gap-2">
                  <Clock size={17} className="mt-1 shrink-0 text-brass-on-light" aria-hidden="true" />
                  {formatEventRange(meeting.startsAt, meeting.endsAt)}
                </p>
                <p className="flex items-start gap-2">
                  <MapPin size={17} className="mt-1 shrink-0 text-brass-on-light" aria-hidden="true" />
                  {meeting.location}
                </p>
              </div>
              {isUpcoming && (
                <div className="mt-6">
                  <AddToCalendar
                    item={{
                      id: meeting.id,
                      title: meeting.title,
                      description: meeting.agenda ? `Agenda:\n${meeting.agenda}` : meeting.type,
                      startsAt: meeting.startsAt,
                      endsAt: meeting.endsAt,
                      location: `${meeting.location}, Lakeside Tower`,
                    }}
                  />
                </div>
              )}

              <PortalSection id="agenda" title="Agenda">
                <EditableText
                  id="agenda-text"
                  label="Agenda"
                  value={meeting.agenda}
                  canEdit={canEdit}
                  emptyText="The agenda hasn't been posted yet."
                  onSave={(agenda) => updateMeeting({ agenda })}
                />
              </PortalSection>

              {(!isUpcoming || meeting.recap) && (
                <PortalSection id="recap" title="Recap">
                  <EditableText
                    id="recap-text"
                    label="Recap"
                    value={meeting.recap ?? ''}
                    canEdit={canEdit}
                    emptyText="A short recap will be posted after the meeting."
                    onSave={(recap) => updateMeeting({ recap })}
                  />
                </PortalSection>
              )}

              <PortalSection id="documents" title="Documents">
                {docs.length === 0 ? (
                  <EmptyNote>No documents for this meeting yet.</EmptyNote>
                ) : (
                  <ul className="mt-6 space-y-3">
                    {docs.map((d) => (
                      <DocumentRow key={d.id} doc={d} meeting={meeting} showMeetingTag={false} />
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
