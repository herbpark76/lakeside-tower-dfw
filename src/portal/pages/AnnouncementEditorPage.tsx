import { useState, type FormEvent } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { Head } from 'vite-react-ssg';
import { marked } from 'marked';
import { ArrowLeft, Paperclip, Plus, X } from 'lucide-react';
import { PortalLayout } from '../components/PortalLayout';
import { ErrorNote } from '../components/ServiceUI';
import {
  checkboxLabelClass,
  inputClass,
  labelClass,
  primaryButtonClass,
  secondaryButtonClass,
} from '../components/formStyles';
import { useAuth, type PortalUser } from '../auth/AuthContext';
import { dataSource, useAnnouncement } from '../data/hooks';
import { formatDateTimeInTZ, toChicagoISO, parseInstant } from '../lib/dates';
import { isAnnouncementScheduled } from '../utils/announcementRules';
import { addDays, todayKey } from '../utils/serviceRules';
import { formatDate } from '../utils/format';
import type { Announcement, AnnouncementCategory, Attachment } from '../data/types';

const CATEGORIES: AnnouncementCategory[] = ['General', 'Maintenance', 'Projects', 'Billing', 'Safety', 'Board'];

function authorFor(user: PortalUser) {
  return {
    authorName: user.displayName,
    authorTitle: user.role === 'staff' ? user.staffTitle ?? 'Building Staff' : 'Board Member',
  };
}

function AnnouncementForm({ user, existing }: { user: PortalUser; existing?: Announcement }) {
  const navigate = useNavigate();
  const scheduledNow = existing ? isAnnouncementScheduled(existing) : false;
  const alreadyPublished = !!existing && !scheduledNow;
  const scheduledDate = existing?.scheduledAt ? existing.publishedAt : '';
  const scheduledTime =
    existing?.scheduledAt && scheduledNow
      ? parseInstant(existing.scheduledAt).toLocaleTimeString('en-GB', {
          hour: '2-digit',
          minute: '2-digit',
          timeZone: 'America/Chicago',
        })
      : '09:00';

  const [title, setTitle] = useState(existing?.title ?? '');
  const [category, setCategory] = useState<AnnouncementCategory>(existing?.category ?? 'General');
  const [body, setBody] = useState(existing?.body ?? '');
  const [pinned, setPinned] = useState(existing?.pinned ?? false);
  const [attachments, setAttachments] = useState<Attachment[]>(existing?.attachments ?? []);
  const [newAttachment, setNewAttachment] = useState('');
  const [when, setWhen] = useState<'now' | 'schedule'>(scheduledNow ? 'schedule' : 'now');
  const [date, setDate] = useState(scheduledNow ? scheduledDate : addDays(todayKey(), 1));
  const [time, setTime] = useState(scheduledTime);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const addAttachment = () => {
    const t = newAttachment.trim();
    if (!t) return;
    setAttachments((list) => [...list, { id: `att-${Date.now()}`, title: t, fileSizeLabel: 'Sample' }]);
    setNewAttachment('');
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return setError('Please add a title.');
    if (!body.trim()) return setError('Please write the announcement.');
    let scheduledAt = '';
    let publishedAt = todayKey();
    if (!alreadyPublished && when === 'schedule') {
      if (!date || !time) return setError('Please choose a date and time to publish.');
      scheduledAt = toChicagoISO(date, time);
      if (parseInstant(scheduledAt).getTime() <= Date.now()) {
        return setError('The scheduled time needs to be in the future. Choose "Publish now" to post it right away.');
      }
      publishedAt = date;
    }
    setError(null);
    setSaving(true);
    const fields = { title: title.trim(), category, body: body.trim(), pinned, attachments };

    let id: string;
    let notice: string;
    if (!existing) {
      const created = await dataSource.createAnnouncement({
        ...fields,
        ...authorFor(user),
        publishedAt,
        scheduledAt: scheduledAt || undefined,
      });
      id = created.id;
      notice = scheduledAt ? 'Scheduled. Owners will see it from the publish time.' : 'Published. Owners can see it now.';
    } else if (alreadyPublished) {
      await dataSource.updateAnnouncement(existing.id, { ...fields, updatedAt: todayKey() });
      id = existing.id;
      notice = 'Changes saved.';
    } else {
      // A scheduled post: '' clears the schedule so it goes live now.
      await dataSource.updateAnnouncement(existing.id, { ...fields, publishedAt, scheduledAt });
      id = existing.id;
      notice = scheduledAt ? 'Schedule updated.' : 'Published. Owners can see it now.';
    }
    navigate(`/portal/announcements/${id}`, { state: { notice } });
  };

  const submitLabel = alreadyPublished ? 'Save changes' : when === 'schedule' ? 'Schedule' : 'Publish now';

  return (
    <form onSubmit={handleSubmit} noValidate className="mt-8 space-y-6">
      <div className="grid gap-5 sm:grid-cols-[1fr_220px]">
        <div>
          <label htmlFor="ann-title" className={labelClass}>Title</label>
          <input id="ann-title" type="text" maxLength={160} value={title} onChange={(e) => setTitle(e.target.value)} className={`mt-1.5 bg-white ${inputClass}`} />
        </div>
        <div>
          <label htmlFor="ann-category" className={labelClass}>Category</label>
          <select id="ann-category" value={category} onChange={(e) => setCategory(e.target.value as AnnouncementCategory)} className={`mt-1.5 bg-white ${inputClass}`}>
            {CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
          </select>
        </div>
      </div>

      <div className="grid gap-5 lg:grid-cols-2">
        <div>
          <label htmlFor="ann-body" className={labelClass}>Message (Markdown: ## heading, **bold**, - list)</label>
          <textarea
            id="ann-body"
            rows={16}
            value={body}
            onChange={(e) => setBody(e.target.value)}
            className={`mt-1.5 bg-white font-mono text-[13px] ${inputClass}`}
          />
        </div>
        <div>
          <p className={labelClass} id="ann-preview-label">Live preview</p>
          <div
            aria-labelledby="ann-preview-label"
            className="mt-1.5 min-h-[200px] border border-dashed border-lake/20 bg-white p-5 break-words lg:h-[calc(100%-1.75rem)] lg:overflow-y-auto"
          >
            {title && <h2 className="serif mb-4 text-3xl leading-tight text-lake">{title}</h2>}
            {body ? (
              <div
                className="journal-body [&_ol]:list-decimal [&_ol]:pl-6 [&_ul]:list-disc [&_ul]:pl-6"
                // Preview of the editor's own text, shown only to them.
                dangerouslySetInnerHTML={{ __html: marked.parse(body, { async: false }) as string }}
              />
            ) : (
              <p className="text-[14px] text-lake/45">Start typing to see how owners will see it.</p>
            )}
          </div>
        </div>
      </div>

      <label className={checkboxLabelClass}>
        <input type="checkbox" className="h-4 w-4 accent-lake" checked={pinned} onChange={(e) => setPinned(e.target.checked)} />
        Pin to the top of Announcements and the portal home page
      </label>

      <fieldset>
        <legend className={labelClass}>Attachments (titles only; no files in the demo)</legend>
        {attachments.length > 0 && (
          <ul className="mt-2 space-y-2">
            {attachments.map((a) => (
              <li key={a.id} className="flex items-center justify-between gap-3 border border-lake/10 bg-white px-4 py-2.5 break-words">
                <span className="flex min-w-0 items-center gap-2 text-[14px] text-lake">
                  <Paperclip size={14} className="shrink-0 text-brass-on-light" /> {a.title}
                </span>
                <button
                  type="button"
                  onClick={() => setAttachments((list) => list.filter((x) => x.id !== a.id))}
                  aria-label={`Remove ${a.title}`}
                  className="shrink-0 text-lake/50 hover:text-red-700"
                >
                  <X size={16} />
                </button>
              </li>
            ))}
          </ul>
        )}
        <div className="mt-2 flex flex-wrap gap-2">
          <label htmlFor="ann-attachment" className="sr-only">Attachment title</label>
          <input
            id="ann-attachment"
            type="text"
            value={newAttachment}
            onChange={(e) => setNewAttachment(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault();
                addAttachment();
              }
            }}
            placeholder="e.g. Pool rules.pdf"
            className={`min-w-0 flex-1 bg-white ${inputClass}`}
          />
          <button type="button" onClick={addAttachment} className={`inline-flex items-center gap-1.5 ${secondaryButtonClass}`}>
            <Plus size={14} /> Add
          </button>
        </div>
      </fieldset>

      {alreadyPublished ? (
        <p className="text-[15px] text-lake/70">
          Published {formatDate(existing.publishedAt)}. Saving keeps it published and marks it as updated today.
        </p>
      ) : (
        <fieldset>
          <legend className={labelClass}>When</legend>
          <div className="mt-2 flex flex-wrap gap-x-6 gap-y-2">
            <label className={checkboxLabelClass}>
              <input type="radio" name="ann-when" className="h-4 w-4 accent-lake" checked={when === 'now'} onChange={() => setWhen('now')} />
              Publish now
            </label>
            <label className={checkboxLabelClass}>
              <input type="radio" name="ann-when" className="h-4 w-4 accent-lake" checked={when === 'schedule'} onChange={() => setWhen('schedule')} />
              Schedule for later
            </label>
          </div>
          {when === 'schedule' && (
            <>
              <div className="mt-3 grid max-w-md grid-cols-2 gap-3">
                <div>
                  <label htmlFor="ann-date" className={labelClass}>Date</label>
                  <input id="ann-date" type="date" min={todayKey()} value={date} onChange={(e) => setDate(e.target.value)} className={`mt-1.5 bg-white ${inputClass}`} />
                </div>
                <div>
                  <label htmlFor="ann-time" className={labelClass}>Time</label>
                  <input id="ann-time" type="time" value={time} onChange={(e) => setTime(e.target.value)} className={`mt-1.5 bg-white ${inputClass}`} />
                </div>
              </div>
              <p className="mt-2 text-[13px] text-lake/60">
                Until then, only staff and board can see it, marked &ldquo;Scheduled.&rdquo;
                {date && time && ` Goes live ${formatDateTimeInTZ(toChicagoISO(date, time))}.`}
              </p>
            </>
          )}
        </fieldset>
      )}

      {error && <ErrorNote>{error}</ErrorNote>}
      <div className="flex flex-wrap gap-2 border-t border-lake/10 pt-6">
        <button type="submit" disabled={saving} className={primaryButtonClass}>
          {saving ? 'Saving…' : submitLabel}
        </button>
        <Link to={existing ? `/portal/announcements/${existing.id}` : '/portal/announcements'} className={secondaryButtonClass}>
          Cancel
        </Link>
      </div>
    </form>
  );
}

export function AnnouncementEditorPage() {
  const { id } = useParams();
  const { user } = useAuth();
  const { announcement, loading } = useAnnouncement(id);
  const isEdit = !!id;
  const canEdit = user?.role === 'staff' || user?.role === 'board';
  const heading = isEdit ? 'Edit Announcement' : 'New Announcement';

  return (
    <>
      <Head>
        <title>{heading} | Owner Portal | Lakeside Tower</title>
        <meta name="robots" content="noindex, nofollow" />
      </Head>
      <PortalLayout>
        <div className="container-wide py-12">
          <Link
            to="/portal/announcements"
            className="inline-flex items-center gap-2 text-[12px] font-semibold uppercase tracking-[0.12em] text-brass-on-light transition hover:text-lake-deep"
          >
            <ArrowLeft size={14} strokeWidth={1.5} />
            Back to Announcements
          </Link>
          <h1 className="display-4 serif mt-6 text-lake">{heading}</h1>
          {!user || (isEdit && loading) ? (
            <p className="mt-8 text-lake/40">Loading…</p>
          ) : !canEdit ? (
            <p className="body-text mt-6 text-lake/70">
              Only building staff and board members can post or edit announcements.
            </p>
          ) : isEdit && !announcement ? (
            <p className="body-text mt-6 text-lake/70">That announcement couldn&rsquo;t be found.</p>
          ) : (
            <AnnouncementForm key={announcement?.id ?? 'new'} user={user} existing={announcement} />
          )}
        </div>
      </PortalLayout>
    </>
  );
}
