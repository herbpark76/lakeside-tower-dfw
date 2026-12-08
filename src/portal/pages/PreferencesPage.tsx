import { useEffect, useState, type FormEvent } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Head } from 'vite-react-ssg';
import { CheckCircle2, Lock } from 'lucide-react';
import { PortalLayout } from '../components/PortalLayout';
import { PortalPageHeader, PortalSection } from '../components/PortalUI';
import { primaryButtonClass } from '../components/formStyles';
import { useAuth, type PortalRole } from '../auth/AuthContext';
import { usePreferences } from '../data/hooks';
import { formatTimeInTZ } from '../lib/dates';
import type {
  MemberPreferences,
  NotificationChannel,
  NotificationFrequency,
  NotificationTopic,
  DirectoryListingPreferences,
} from '../data/types';

const TOPICS: { id: NotificationTopic; label: string; hint: string }[] = [
  { id: 'urgent', label: 'Urgent Building Alerts', hint: 'Water shut-offs, fire alarms, elevator outages' },
  { id: 'maintenance', label: 'Maintenance & Amenity Closures', hint: 'Pool, garage, fitness center and other closures' },
  { id: 'projects', label: 'Project Updates', hint: 'New updates on building projects' },
  { id: 'events', label: 'Events & RSVP Reminders', hint: 'New events and reminders for ones you RSVP to' },
  { id: 'board', label: 'Board & Meeting Notices', hint: 'Meeting dates, agendas and board notices' },
  { id: 'documents', label: 'New Documents', hint: 'When minutes, forms or other documents are posted' },
];

const CHANNELS: { id: NotificationChannel; label: string }[] = [
  { id: 'email', label: 'Email' },
  { id: 'text', label: 'Text message' },
];

const FREQUENCIES: { id: NotificationFrequency; label: string; hint: string }[] = [
  { id: 'immediate', label: 'As They Happen', hint: 'One message per notice' },
  { id: 'daily', label: 'Daily Digest', hint: 'One summary each evening' },
  { id: 'weekly', label: 'Weekly Digest', hint: 'One summary each Monday' },
];

const checkboxClass = 'h-5 w-5 cursor-pointer accent-lake disabled:cursor-not-allowed';

function isLocked(topic: NotificationTopic, channel: NotificationChannel) {
  return topic === 'urgent' && channel === 'email';
}

function PreferencesForm({
  initial,
  role,
  onSave,
}: {
  initial: MemberPreferences;
  role: PortalRole;
  onSave: (prefs: MemberPreferences) => Promise<MemberPreferences>;
}) {
  const location = useLocation();
  const [prefs, setPrefs] = useState<MemberPreferences>(initial);
  const [saving, setSaving] = useState(false);
  const [savedAt, setSavedAt] = useState<string | null>(null);

  // Links like /portal/preferences#directory-listing jump to that section.
  useEffect(() => {
    if (!location.hash) return;
    document.getElementById(location.hash.slice(1))?.scrollIntoView();
  }, [location.hash]);

  const change = (next: MemberPreferences) => {
    setPrefs(next);
    setSavedAt(null);
  };

  const toggleNotification = (topic: NotificationTopic, channel: NotificationChannel) => {
    if (isLocked(topic, channel)) return;
    change({
      ...prefs,
      notifications: {
        ...prefs.notifications,
        [topic]: { ...prefs.notifications[topic], [channel]: !prefs.notifications[topic][channel] },
      },
    });
  };

  const setDirectory = (patch: Partial<DirectoryListingPreferences>) =>
    change({ ...prefs, directory: { ...prefs.directory, ...patch } });

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setSaving(true);
    const saved = await onSave(prefs);
    setPrefs(saved);
    setSaving(false);
    setSavedAt(saved.savedAt ?? new Date().toISOString());
  };

  const alwaysListed = role === 'board' || role === 'staff';

  return (
    <form onSubmit={handleSubmit}>
      {/* Notifications */}
      <PortalSection
        id="notifications"
        title="Notifications"
        intro="Choose which notices reach you, and how."
      >
        <div className="mt-6 overflow-x-auto border border-lake/10 bg-white">
          <table className="w-full min-w-[300px] border-collapse text-left">
            <thead>
              <tr className="border-b border-lake/10">
                <th scope="col" className="p-4 text-[14px] font-semibold text-lake/70">
                  Topic
                </th>
                {CHANNELS.map((c) => (
                  <th
                    key={c.id}
                    scope="col"
                    className="w-20 p-4 text-center text-[14px] font-semibold text-lake/70 sm:w-36"
                  >
                    {c.label}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {TOPICS.map((t) => (
                <tr key={t.id} className="border-b border-lake/10 last:border-b-0">
                  <th scope="row" className="p-4 align-top font-normal break-words">
                    <span className="block text-[15px] font-semibold text-lake">{t.label}</span>
                    <span className="mt-0.5 block text-[13px] leading-5 text-lake/55">{t.hint}</span>
                  </th>
                  {CHANNELS.map((c) => {
                    const locked = isLocked(t.id, c.id);
                    return (
                      <td key={c.id} className="p-4 text-center align-top">
                        <label className="inline-flex flex-col items-center gap-1">
                          <input
                            type="checkbox"
                            className={checkboxClass}
                            checked={locked ? true : prefs.notifications[t.id][c.id]}
                            disabled={locked}
                            onChange={() => toggleNotification(t.id, c.id)}
                            aria-label={`${t.label} by ${c.label.toLowerCase()}${locked ? ' (always on)' : ''}`}
                          />
                          {locked && (
                            <span className="inline-flex items-center gap-1 text-[12px] text-lake/55" aria-hidden="true">
                              <Lock size={11} />
                              Always on
                            </span>
                          )}
                        </label>
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="mt-3 text-[14px] leading-6 text-lake/60">
          Urgent Building Alerts always go out by email so no one misses a safety notice.
        </p>

        <fieldset className="mt-10">
          <legend className="serif text-2xl text-lake">How Often</legend>
          <p className="mt-1 text-[14px] text-lake/60">
            Applies to everything except Urgent Building Alerts, which always go out right away.
          </p>
          <div className="mt-4 grid gap-3 sm:grid-cols-3">
            {FREQUENCIES.map((f) => {
              const selected = prefs.frequency === f.id;
              return (
                <label
                  key={f.id}
                  className={`flex cursor-pointer items-start gap-3 border bg-white p-4 transition ${
                    selected ? 'border-brass ring-1 ring-brass/40' : 'border-lake/10 hover:border-brass/60'
                  }`}
                >
                  <input
                    type="radio"
                    name="frequency"
                    value={f.id}
                    checked={selected}
                    onChange={() => change({ ...prefs, frequency: f.id })}
                    className="mt-1 h-4 w-4 accent-lake"
                  />
                  <span>
                    <span className="block text-[15px] font-semibold text-lake">{f.label}</span>
                    <span className="block text-[13px] text-lake/55">{f.hint}</span>
                  </span>
                </label>
              );
            })}
          </div>
        </fieldset>

        <p className="mt-8 border-l-2 border-brass/50 pl-4 text-[15px] leading-6 text-lake/70">
          Billing notices continue to come from the management company. They aren&rsquo;t part of
          these settings.
        </p>
      </PortalSection>

      {/* Directory Listing */}
      <PortalSection
        id="directory-listing"
        title="Directory Listing"
        intro={
          <>
            Decide what other owners see in the{' '}
            <Link to="/portal/directory" className="font-semibold text-brass-on-light hover:text-lake">
              Directory
            </Link>
            . It&rsquo;s visible only to signed-in owners.
          </>
        }
      >
        {alwaysListed ? (
          <p className="mt-6 border border-lake/10 bg-white p-5 text-[15px] leading-6 text-lake/70">
            {role === 'staff'
              ? 'Management staff are always listed in the directory so owners can reach them.'
              : 'Board members are always listed in the directory so owners can reach them.'}
          </p>
        ) : (
          <div className="mt-6 divide-y divide-lake/10 border border-lake/10 bg-white">
            <label className="flex cursor-pointer items-start gap-4 p-5">
              <input
                type="checkbox"
                className={`mt-0.5 ${checkboxClass}`}
                checked={prefs.directory.listed}
                onChange={() => setDirectory({ listed: !prefs.directory.listed })}
              />
              <span>
                <span className="block text-[15px] font-semibold text-lake">List me in the directory</span>
                <span className="block text-[13px] text-lake/55">Shows your name and unit to other owners.</span>
              </span>
            </label>
            <label
              className={`flex items-start gap-4 p-5 ${prefs.directory.listed ? 'cursor-pointer' : 'opacity-50'}`}
            >
              <input
                type="checkbox"
                className={`mt-0.5 ${checkboxClass}`}
                checked={prefs.directory.shareEmail}
                disabled={!prefs.directory.listed}
                onChange={() => setDirectory({ shareEmail: !prefs.directory.shareEmail })}
              />
              <span>
                <span className="block text-[15px] font-semibold text-lake">Share my email</span>
                <span className="block text-[13px] text-lake/55">The email address management has on file.</span>
              </span>
            </label>
            <label
              className={`flex items-start gap-4 p-5 ${prefs.directory.listed ? 'cursor-pointer' : 'opacity-50'}`}
            >
              <input
                type="checkbox"
                className={`mt-0.5 ${checkboxClass}`}
                checked={prefs.directory.sharePhone}
                disabled={!prefs.directory.listed}
                onChange={() => setDirectory({ sharePhone: !prefs.directory.sharePhone })}
              />
              <span>
                <span className="block text-[15px] font-semibold text-lake">Share my phone</span>
                <span className="block text-[13px] text-lake/55">The phone number management has on file.</span>
              </span>
            </label>
          </div>
        )}
      </PortalSection>

      {/* Save */}
      <div className="mt-12 flex flex-wrap items-center gap-4 border-t border-lake/10 pt-8">
        <button type="submit" disabled={saving} className={primaryButtonClass}>
          {saving ? 'Saving…' : 'Save preferences'}
        </button>
        <p role="status" aria-live="polite" className="text-[15px] font-semibold text-green-700">
          {savedAt && (
            <span className="inline-flex items-center gap-1.5">
              <CheckCircle2 size={18} strokeWidth={2} />
              Saved at {formatTimeInTZ(savedAt)}
            </span>
          )}
        </p>
      </div>
      <p className="mt-4 text-[13px] leading-5 text-lake/55">
        Demo only: your choices are saved in this browser. No emails or text messages are actually
        sent.
      </p>
    </form>
  );
}

export function PreferencesPage() {
  const { user } = useAuth();
  const { preferences, loading, savePreferences } = usePreferences(user?.id);

  return (
    <>
      <Head>
        <title>Preferences | Owner Portal | Lakeside Tower</title>
        <meta name="description" content="Notification and directory preferences for Lakeside Tower owners." />
        <meta name="robots" content="noindex, nofollow" />
      </Head>
      <PortalLayout>
        <div className="container-wide py-12">
          <PortalPageHeader
            title="Preferences"
            intro="How the portal keeps in touch with you, and what other owners see in the directory."
          />
          {loading || !preferences || !user ? (
            <p className="mt-8 text-lake/40">Loading…</p>
          ) : (
            <PreferencesForm initial={preferences} role={user.role} onSave={savePreferences} />
          )}
        </div>
      </PortalLayout>
    </>
  );
}
