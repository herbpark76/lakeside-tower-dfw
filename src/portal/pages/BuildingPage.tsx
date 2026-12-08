import { useState, type FormEvent, type ReactNode } from 'react';
import { Head } from 'vite-react-ssg';
import { AlertTriangle, CheckCircle2, Pencil } from 'lucide-react';
import { PortalLayout } from '../components/PortalLayout';
import { PortalPageHeader, PortalSection, FilterPills } from '../components/PortalUI';
import { AMENITY_STYLES } from '../components/amenityStyles';
import {
  inputClass,
  labelClass,
  primaryButtonClass,
  secondaryButtonClass,
} from '../components/formStyles';
import { useAuth } from '../auth/AuthContext';
import { useAmenityStatus, useProjects, useIssues } from '../data/hooks';
import { formatDateLong } from '../lib/dates';
import { formatEventDate } from '../utils/format';
import type {
  AmenityStatus,
  AmenityStatusPatch,
  AmenityStatusType,
  IssueCategory,
  IssueReport,
  IssueStatus,
  NewIssueInput,
  Project,
  ProjectStatus,
} from '../data/types';

// ---------------------------------------------------------------------------
// Labels and colors
// ---------------------------------------------------------------------------

const AMENITY_STATUS_OPTIONS: AmenityStatusType[] = ['open', 'limited', 'closed'];

const PROJECT_STATUS: Record<ProjectStatus, { label: string; chip: string }> = {
  planned: { label: 'Planned', chip: 'border-lake/15 bg-lake/5 text-lake/70' },
  in_progress: { label: 'In Progress', chip: 'border-amber-500/20 bg-amber-50 text-amber-700' },
  complete: { label: 'Complete', chip: 'border-green-600/20 bg-green-50 text-green-700' },
};

const PROJECT_FILTERS: { value: ProjectStatus | 'all'; label: string }[] = [
  { value: 'all', label: 'All' },
  { value: 'planned', label: 'Planned' },
  { value: 'in_progress', label: 'In Progress' },
  { value: 'complete', label: 'Complete' },
];

const ISSUE_CATEGORIES: IssueCategory[] = [
  'Plumbing',
  'Electrical',
  'Heating & Cooling',
  'Elevator',
  'Common Area',
  'Garage',
  'Amenity',
  'Other',
];

const ISSUE_STATUS: Record<IssueStatus, { label: string; chip: string }> = {
  submitted: { label: 'Submitted', chip: 'border-lake/15 bg-lake/5 text-lake/70' },
  acknowledged: { label: 'Acknowledged', chip: 'border-brass/30 bg-brass/10 text-brass-on-light' },
  in_progress: { label: 'In Progress', chip: 'border-amber-500/20 bg-amber-50 text-amber-700' },
  resolved: { label: 'Resolved', chip: 'border-green-600/20 bg-green-50 text-green-700' },
};

const ISSUE_STATUS_ORDER: IssueStatus[] = ['submitted', 'acknowledged', 'in_progress', 'resolved'];

function Chip({ className, children }: { className: string; children: ReactNode }) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[12px] font-semibold ${className}`}
    >
      {children}
    </span>
  );
}

// ---------------------------------------------------------------------------
// Building Status
// ---------------------------------------------------------------------------

function AmenityCard({
  amenity,
  canEdit,
  onSave,
}: {
  amenity: AmenityStatus;
  canEdit: boolean;
  onSave: (id: string, patch: AmenityStatusPatch) => Promise<unknown>;
}) {
  const [editing, setEditing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [justSaved, setJustSaved] = useState(false);
  const [status, setStatus] = useState<AmenityStatusType>(amenity.status);
  const [message, setMessage] = useState(amenity.message ?? '');
  const [until, setUntil] = useState(amenity.until ?? '');
  const style = AMENITY_STYLES[amenity.status];

  const startEdit = () => {
    setStatus(amenity.status);
    setMessage(amenity.message ?? '');
    setUntil(amenity.until ?? '');
    setJustSaved(false);
    setEditing(true);
  };

  const handleSave = async (e: FormEvent) => {
    e.preventDefault();
    setSaving(true);
    await onSave(amenity.id, { status, message: message.trim(), until });
    setSaving(false);
    setEditing(false);
    setJustSaved(true);
  };

  return (
    <div className="flex flex-col border border-lake/10 bg-white p-5 break-words">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <h3 className="serif min-w-0 text-xl leading-snug text-lake">{amenity.amenity}</h3>
        <Chip className={`${style.chip} ${style.label}`}>
          <span className={`h-2 w-2 rounded-full ${style.dot}`} aria-hidden="true" />
          {style.name}
        </Chip>
      </div>

      {editing ? (
        <form onSubmit={handleSave} className="mt-4 space-y-4">
          <fieldset>
            <legend className={labelClass}>Status</legend>
            <div className="mt-1.5 flex flex-wrap gap-2">
              {AMENITY_STATUS_OPTIONS.map((opt) => {
                const s = AMENITY_STYLES[opt];
                const selected = status === opt;
                return (
                  <button
                    key={opt}
                    type="button"
                    onClick={() => setStatus(opt)}
                    aria-pressed={selected}
                    className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-[13px] font-semibold transition ${
                      selected ? `${s.chip} ${s.label} ring-1 ring-current` : 'border-lake/15 text-lake/60 hover:border-brass'
                    }`}
                  >
                    <span className={`h-2 w-2 rounded-full ${s.dot}`} aria-hidden="true" />
                    {s.name}
                  </button>
                );
              })}
            </div>
          </fieldset>
          <div>
            <label htmlFor={`${amenity.id}-message`} className={labelClass}>
              Message for owners
            </label>
            <input
              id={`${amenity.id}-message`}
              type="text"
              value={message}
              maxLength={140}
              onChange={(e) => setMessage(e.target.value)}
              placeholder="e.g. Closed for pump replacement"
              className={`mt-1.5 ${inputClass}`}
            />
          </div>
          <div>
            <label htmlFor={`${amenity.id}-until`} className={labelClass}>
              Until (optional)
            </label>
            <input
              id={`${amenity.id}-until`}
              type="date"
              value={until}
              onChange={(e) => setUntil(e.target.value)}
              className={`mt-1.5 ${inputClass}`}
            />
          </div>
          <div className="flex flex-wrap gap-2">
            <button type="submit" disabled={saving} className={primaryButtonClass}>
              {saving ? 'Saving…' : 'Save'}
            </button>
            <button type="button" onClick={() => setEditing(false)} className={secondaryButtonClass}>
              Cancel
            </button>
          </div>
        </form>
      ) : (
        <>
          {amenity.message && (
            <p className="mt-3 text-[15px] leading-6 text-lake/70">{amenity.message}</p>
          )}
          {amenity.until && (
            <p className="mt-2 text-[14px] font-semibold text-lake/70">
              Until {formatDateLong(amenity.until)}
            </p>
          )}
          <p className="mt-auto pt-4 text-[13px] text-lake/50">
            Last updated {formatDateLong(amenity.updatedAt)}
          </p>
          {justSaved && (
            <p role="status" className="mt-2 text-[13px] font-semibold text-green-700">
              Saved. Owners now see this here and on the portal home page.
            </p>
          )}
          {canEdit && (
            <button
              type="button"
              onClick={startEdit}
              className="mt-3 inline-flex items-center gap-1.5 self-start text-[13px] font-semibold text-brass-on-light transition hover:text-lake"
            >
              <Pencil size={14} strokeWidth={1.75} />
              Update status
            </button>
          )}
        </>
      )}
    </div>
  );
}

// ---------------------------------------------------------------------------
// Projects
// ---------------------------------------------------------------------------

function ProjectCard({ project }: { project: Project }) {
  const status = PROJECT_STATUS[project.status];
  const updates = [...project.updates].sort((a, b) => b.date.localeCompare(a.date));
  return (
    <article className="border border-lake/10 bg-white p-6 break-words">
      <div className="flex flex-wrap items-center gap-3">
        <Chip className={status.chip}>{status.label}</Chip>
        {project.targetDate && (
          <span className="text-[14px] text-lake/60">
            Target: {formatDateLong(project.targetDate)}
          </span>
        )}
      </div>
      <h3 className="serif mt-3 text-2xl leading-snug text-lake">{project.title}</h3>
      <p className="mt-2 text-[15px] leading-7 text-lake/70">{project.summary}</p>
      {updates.length > 0 && (
        <div className="mt-5 border-t border-lake/10 pt-4">
          <h4 className="serif text-lg text-lake">Updates</h4>
          <ol className="mt-3 space-y-3">
            {updates.map((u, i) => (
              <li key={`${u.date}-${i}`} className="border-l-2 border-brass/40 pl-4">
                <p className="text-[13px] font-semibold text-lake/60">{formatDateLong(u.date)}</p>
                <p className="mt-0.5 text-[15px] leading-6 text-lake/80">{u.text}</p>
              </li>
            ))}
          </ol>
        </div>
      )}
    </article>
  );
}

// ---------------------------------------------------------------------------
// Report an Issue
// ---------------------------------------------------------------------------

function ReportIssueForm({
  onSubmit,
}: {
  onSubmit: (input: Omit<NewIssueInput, 'reportedByUserId' | 'reporterName' | 'reporterUnit'>) => Promise<unknown>;
}) {
  const [category, setCategory] = useState<IssueCategory | ''>('');
  const [location, setLocation] = useState('');
  const [description, setDescription] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!category || !location.trim() || !description.trim()) {
      setError('Please choose a category and fill in the location and description.');
      return;
    }
    setError('');
    setSubmitting(true);
    await onSubmit({ category, location: location.trim(), description: description.trim() });
    setSubmitting(false);
    setSubmitted(true);
    setCategory('');
    setLocation('');
    setDescription('');
  };

  if (submitted) {
    return (
      <div role="status" className="mt-6 border border-green-600/20 bg-green-50 p-6">
        <p className="flex items-center gap-2 text-[16px] font-semibold text-green-800">
          <CheckCircle2 size={18} strokeWidth={2} />
          Thanks, your report was sent.
        </p>
        <p className="mt-2 text-[15px] leading-6 text-lake/70">
          It now appears below with the status &ldquo;Submitted.&rdquo; You&rsquo;ll see the status
          change here as building management works on it.
        </p>
        <button
          type="button"
          onClick={() => setSubmitted(false)}
          className={`mt-4 ${secondaryButtonClass}`}
        >
          Report another issue
        </button>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="mt-6 space-y-5 border border-lake/10 bg-white p-6">
      <div className="grid gap-5 sm:grid-cols-2">
        <div>
          <label htmlFor="issue-category" className={labelClass}>
            Category
          </label>
          <select
            id="issue-category"
            value={category}
            onChange={(e) => setCategory(e.target.value as IssueCategory)}
            className={`mt-1.5 ${inputClass}`}
            required
          >
            <option value="" disabled>
              Choose a category
            </option>
            {ISSUE_CATEGORIES.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label htmlFor="issue-location" className={labelClass}>
            Location
          </label>
          <input
            id="issue-location"
            type="text"
            value={location}
            maxLength={120}
            onChange={(e) => setLocation(e.target.value)}
            placeholder="e.g. Unit 402 kitchen, or P2 garage by the elevator"
            className={`mt-1.5 ${inputClass}`}
            required
          />
        </div>
      </div>
      <div>
        <label htmlFor="issue-description" className={labelClass}>
          Description
        </label>
        <textarea
          id="issue-description"
          value={description}
          maxLength={1000}
          rows={4}
          onChange={(e) => setDescription(e.target.value)}
          placeholder="What's happening, and since when?"
          className={`mt-1.5 ${inputClass}`}
          required
        />
      </div>
      {error && (
        <p role="alert" className="text-[14px] font-semibold text-red-700">
          {error}
        </p>
      )}
      <button type="submit" disabled={submitting} className={primaryButtonClass}>
        {submitting ? 'Sending…' : 'Send report'}
      </button>
    </form>
  );
}

function IssueCard({
  issue,
  showReporter,
  canChangeStatus,
  onStatusChange,
}: {
  issue: IssueReport;
  showReporter: boolean;
  canChangeStatus: boolean;
  onStatusChange: (id: string, status: IssueStatus) => void;
}) {
  const status = ISSUE_STATUS[issue.status];
  return (
    <article className="border border-lake/10 bg-white p-5 break-words">
      <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
        <span className="eyebrow text-brass-on-light">{issue.category}</span>
        <Chip className={status.chip}>{status.label}</Chip>
      </div>
      <h4 className="serif mt-2 text-xl leading-snug text-lake">{issue.location}</h4>
      <p className="mt-1.5 text-[15px] leading-6 text-lake/70">{issue.description}</p>
      <p className="mt-3 text-[13px] text-lake/50">
        Reported {formatEventDate(issue.createdAt)}
        {showReporter && (
          <>
            {' '}by {issue.reporterName}
            {issue.reporterUnit && `, ${issue.reporterUnit}`}
          </>
        )}
        {issue.updatedAt !== issue.createdAt && <> · Updated {formatEventDate(issue.updatedAt)}</>}
      </p>
      {canChangeStatus && (
        <div className="mt-4 flex flex-wrap items-center gap-2">
          <label htmlFor={`${issue.id}-status`} className={labelClass}>
            Change status
          </label>
          <select
            id={`${issue.id}-status`}
            value={issue.status}
            onChange={(e) => onStatusChange(issue.id, e.target.value as IssueStatus)}
            className="border border-lake/20 bg-white px-3 py-1.5 text-[14px] text-lake focus:border-brass focus:outline-none"
          >
            {ISSUE_STATUS_ORDER.map((s) => (
              <option key={s} value={s}>
                {ISSUE_STATUS[s].label}
              </option>
            ))}
          </select>
        </div>
      )}
    </article>
  );
}

// ---------------------------------------------------------------------------
// Page
// ---------------------------------------------------------------------------

export function BuildingPage() {
  const { user } = useAuth();
  const { amenities, loading: amenitiesLoading, updateAmenity } = useAmenityStatus();
  const { projects, loading: projectsLoading } = useProjects();
  const { issues, loading: issuesLoading, createIssue, updateIssueStatus } = useIssues();
  const [projectFilter, setProjectFilter] = useState<ProjectStatus | 'all'>('all');

  const isStaff = user?.role === 'staff';
  const seesAllReports = user?.role === 'staff' || user?.role === 'board';

  const filteredProjects =
    projectFilter === 'all' ? projects : projects.filter((p) => p.status === projectFilter);

  // Owners see only their own reports. (With a real backend this would be
  // enforced on the server, not just filtered here.)
  const visibleIssues = seesAllReports
    ? issues
    : issues.filter((i) => i.reportedByUserId === user?.id);

  const handleCreateIssue = (
    input: Omit<NewIssueInput, 'reportedByUserId' | 'reporterName' | 'reporterUnit'>,
  ) =>
    createIssue({
      ...input,
      reportedByUserId: user?.id ?? '',
      reporterName: user?.displayName ?? '',
      reporterUnit: user?.role === 'staff' ? user.staffTitle ?? '' : user?.unit ?? '',
    });

  return (
    <>
      <Head>
        <title>Building | Owner Portal | Lakeside Tower</title>
        <meta name="description" content="Amenity status, building projects and issue reports for Lakeside Tower owners." />
        <meta name="robots" content="noindex, nofollow" />
      </Head>
      <PortalLayout>
        <div className="container-wide py-12">
          <PortalPageHeader
            title="Building"
            intro="What's open, what's being worked on, and a place to report non-urgent problems."
          />
          <nav aria-label="On this page" className="mt-6 flex flex-wrap gap-x-6 gap-y-2 text-[14px] font-semibold">
            <a href="#building-status" className="text-brass-on-light hover:text-lake">Building Status</a>
            <a href="#projects" className="text-brass-on-light hover:text-lake">Projects</a>
            <a href="#report-an-issue" className="text-brass-on-light hover:text-lake">Report an Issue</a>
          </nav>

          {/* Building Status */}
          <PortalSection
            id="building-status"
            title="Building Status"
            intro={
              isStaff
                ? 'Use "Update status" on any amenity. Changes show here and on the portal home page right away.'
                : 'Current status of shared amenities, updated by building staff.'
            }
          >
            {amenitiesLoading ? (
              <p className="mt-6 text-lake/40">Loading…</p>
            ) : (
              <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {amenities.map((a) => (
                  <AmenityCard key={a.id} amenity={a} canEdit={isStaff} onSave={updateAmenity} />
                ))}
              </div>
            )}
          </PortalSection>

          {/* Projects */}
          <PortalSection
            id="projects"
            title="Projects"
            intro="Work planned or underway around the building, with the latest updates first."
          >
            <FilterPills
              label="Filter projects by status"
              options={PROJECT_FILTERS}
              value={projectFilter}
              onChange={setProjectFilter}
            />
            {projectsLoading ? (
              <p className="mt-6 text-lake/40">Loading…</p>
            ) : filteredProjects.length === 0 ? (
              <p className="mt-6 border border-dashed border-lake/20 p-6 text-[15px] text-lake/60">
                No {PROJECT_STATUS[projectFilter as ProjectStatus]?.label.toLowerCase() ?? ''} projects right now.
              </p>
            ) : (
              <div className="mt-6 grid gap-4 lg:grid-cols-2">
                {filteredProjects.map((p) => (
                  <ProjectCard key={p.id} project={p} />
                ))}
              </div>
            )}
          </PortalSection>

          {/* Report an Issue */}
          <PortalSection id="report-an-issue" title="Report an Issue">
            <div className="mt-6 flex gap-3 border border-red-600/20 bg-red-50 p-5">
              <AlertTriangle size={20} className="mt-0.5 shrink-0 text-red-700" strokeWidth={1.75} />
              <p className="text-[15px] leading-6 text-lake/80">
                <strong className="text-red-800">Urgent problem?</strong> For a water leak, fire,
                smoke, or anything that affects safety, go to the front desk right away. This form is
                for non-urgent items only.
              </p>
            </div>

            <ReportIssueForm onSubmit={handleCreateIssue} />

            <h3 className="serif mt-12 text-2xl text-lake">
              {seesAllReports ? 'All Reports' : 'Your Reports'}
            </h3>
            <p className="mt-2 text-[15px] text-lake/60">
              {isStaff
                ? 'Every report from owners. Change a status and the owner sees it on their Building page.'
                : seesAllReports
                  ? 'Every report from owners. Building staff update the status.'
                  : 'Only you and building staff can see your reports.'}
            </p>
            {issuesLoading ? (
              <p className="mt-6 text-lake/40">Loading…</p>
            ) : visibleIssues.length === 0 ? (
              <p className="mt-6 border border-dashed border-lake/20 p-6 text-[15px] text-lake/60">
                You haven&rsquo;t reported anything yet.
              </p>
            ) : (
              <div className="mt-6 grid gap-4 lg:grid-cols-2">
                {visibleIssues.map((i) => (
                  <IssueCard
                    key={i.id}
                    issue={i}
                    showReporter={seesAllReports}
                    canChangeStatus={isStaff}
                    onStatusChange={updateIssueStatus}
                  />
                ))}
              </div>
            )}
          </PortalSection>
        </div>
      </PortalLayout>
    </>
  );
}
