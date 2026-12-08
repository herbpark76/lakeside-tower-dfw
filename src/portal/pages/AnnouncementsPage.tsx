import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Head } from 'vite-react-ssg';
import { Pin, Paperclip, ArrowRight, Plus, Clock, Archive } from 'lucide-react';
import { PortalLayout } from '../components/PortalLayout';
import { FilterPills } from '../components/PortalUI';
import { RoleNote } from '../components/ServiceUI';
import { primaryButtonClass } from '../components/formStyles';
import { useAuth } from '../auth/AuthContext';
import { useAnnouncements } from '../data/hooks';
import { formatDate } from '../utils/format';
import { formatDateTimeInTZ } from '../lib/dates';
import { isAnnouncementLive, isAnnouncementScheduled } from '../utils/announcementRules';
import type { AnnouncementCategory } from '../data/types';

const CATEGORIES: (AnnouncementCategory | 'All')[] = [
  'All',
  'General',
  'Maintenance',
  'Projects',
  'Billing',
  'Safety',
  'Board',
];

type View = 'live' | 'scheduled' | 'archived';
const VIEWS: { value: View; label: string }[] = [
  { value: 'live', label: 'Published' },
  { value: 'scheduled', label: 'Scheduled' },
  { value: 'archived', label: 'Archived' },
];

export function AnnouncementsPage() {
  const { user } = useAuth();
  const canEdit = user?.role === 'staff' || user?.role === 'board';
  const { announcements, loading } = useAnnouncements(canEdit);
  const [filter, setFilter] = useState<AnnouncementCategory | 'All'>('All');
  const [view, setView] = useState<View>('live');

  const inView = announcements.filter((a) =>
    !canEdit || view === 'live'
      ? isAnnouncementLive(a)
      : view === 'scheduled'
        ? !a.archived && isAnnouncementScheduled(a)
        : !!a.archived,
  );
  const filtered = filter === 'All' ? inView : inView.filter((a) => a.category === filter);
  const scheduledCount = announcements.filter((a) => !a.archived && isAnnouncementScheduled(a)).length;

  return (
    <>
      <Head>
        <title>Announcements | Owner Portal | Lakeside Tower</title>
        <meta name="description" content="Community announcements for Lakeside Tower owners." />
        <meta name="robots" content="noindex, nofollow" />
      </Head>
      <PortalLayout>
        <div className="container-wide py-12">
          <p className="eyebrow text-brass-on-light">Owner Portal</p>
          <h1 className="display-4 serif mt-4 text-lake">Announcements</h1>

          <Link
            to="/portal/announcements/polls"
            className="mt-6 flex items-center justify-between gap-4 border border-lake/10 bg-white px-5 py-4 break-words transition hover:border-brass"
          >
            <span>
              <span className="serif block text-2xl text-lake">Polls</span>
              <span className="block text-[14px] text-lake/60">
                Quick, informal polls from the board and staff. One answer per unit.
              </span>
            </span>
            <ArrowRight size={18} className="shrink-0 text-brass-on-light" />
          </Link>

          {canEdit && (
            <>
              <RoleNote>
                As {user?.role === 'staff' ? 'staff' : 'a board member'}, you can post, edit, pin, schedule and
                archive announcements. Owners see only published posts; scheduled and archived ones are visible
                to staff and board only.
              </RoleNote>
              <div className="mt-6 flex flex-wrap items-center gap-4">
                <Link to="/portal/announcements/new" className={`inline-flex items-center gap-2 ${primaryButtonClass}`}>
                  <Plus size={15} /> New Announcement
                </Link>
              </div>
              <FilterPills
                label="Show published, scheduled or archived"
                options={VIEWS.map((v) => ({
                  ...v,
                  label: v.value === 'scheduled' && scheduledCount > 0 ? `${v.label} (${scheduledCount})` : v.label,
                }))}
                value={view}
                onChange={setView}
              />
            </>
          )}

          {/* Category pills */}
          <div className="mt-4 flex flex-wrap gap-2" role="group" aria-label="Filter by category">
            {CATEGORIES.map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setFilter(cat)}
                aria-pressed={filter === cat}
                className={`px-4 py-2 text-[12px] font-semibold uppercase tracking-[0.12em] transition ${
                  filter === cat
                    ? 'bg-lake text-cream'
                    : 'border border-lake/15 text-lake/60 hover:border-brass hover:text-lake'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>

          {loading ? (
            <p className="mt-8 text-lake/40">Loading…</p>
          ) : (
            <div className="mt-8 space-y-4">
              {filtered.map((a) => (
                <Link
                  key={a.id}
                  to={`/portal/announcements/${a.id}`}
                  className="block border border-lake/10 bg-white p-6 break-words transition hover:border-brass"
                >
                  <div className="flex flex-wrap items-center gap-2">
                    {a.pinned && <Pin size={13} className="text-brass-on-light" />}
                    <span className="eyebrow text-brass-on-light">{a.category}</span>
                    <span className="text-[12px] text-lake/40">·</span>
                    <span className="text-[12px] text-lake/50">{formatDate(a.publishedAt)}</span>
                    {a.attachments && a.attachments.length > 0 && (
                      <Paperclip size={12} className="ml-1 text-lake/40" />
                    )}
                    {isAnnouncementScheduled(a) && !a.archived && (
                      <span className="inline-flex items-center gap-1 rounded-full border border-amber-500/30 bg-amber-50 px-2 py-0.5 text-[11px] font-semibold text-amber-800">
                        <Clock size={11} /> Scheduled · {a.scheduledAt && formatDateTimeInTZ(a.scheduledAt)}
                      </span>
                    )}
                    {a.archived && (
                      <span className="inline-flex items-center gap-1 rounded-full border border-lake/15 bg-lake/5 px-2 py-0.5 text-[11px] font-semibold text-lake/60">
                        <Archive size={11} /> Archived
                      </span>
                    )}
                  </div>
                  <h2 className="serif text-xl text-lake mt-2 leading-snug">{a.title}</h2>
                  <p className="mt-1.5 text-[12px] text-lake/40">
                    {a.authorName} · {a.authorTitle}
                  </p>
                  <p className="mt-2 text-[14px] leading-6 text-lake/60 line-clamp-2">
                    {a.body.replace(/[#*]/g, '').slice(0, 160)}…
                  </p>
                </Link>
              ))}
              {filtered.length === 0 && (
                <p className="text-lake/40">
                  {view === 'scheduled' && canEdit
                    ? 'Nothing scheduled.'
                    : view === 'archived' && canEdit
                      ? 'Nothing archived.'
                      : 'No announcements in this category.'}
                </p>
              )}
            </div>
          )}
        </div>
      </PortalLayout>
    </>
  );
}
