import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Head } from 'vite-react-ssg';
import { Mail, Phone, Search, ArrowRight } from 'lucide-react';
import { PortalLayout } from '../components/PortalLayout';
import { PortalPageHeader, PortalSection } from '../components/PortalUI';
import { inputClass } from '../components/formStyles';
import { useAuth } from '../auth/AuthContext';
import { useDirectory, usePreferences } from '../data/hooks';
import type { DirectoryEntry, MemberPreferences } from '../data/types';

function subtitle(entry: DirectoryEntry): string {
  if (entry.isStaff) return entry.staffTitle ?? 'Management Staff';
  if (entry.isBoard) {
    return [entry.boardTitle, entry.unit].filter(Boolean).join(' · ');
  }
  return entry.unit;
}

function EntryCard({ entry, isYou }: { entry: DirectoryEntry; isYou: boolean }) {
  return (
    <li
      className={`border bg-white p-5 break-words ${
        isYou ? 'border-brass ring-1 ring-brass/40' : 'border-lake/10'
      }`}
    >
      <div className="flex flex-wrap items-center gap-2">
        <h3 className="serif min-w-0 text-xl leading-snug text-lake">{entry.displayName}</h3>
        {isYou && (
          <span className="rounded-full bg-brass px-2 py-0.5 text-[11px] font-bold uppercase tracking-wider text-lake-deep">
            You
          </span>
        )}
      </div>
      <p className="mt-0.5 text-[14px] text-lake/60">{subtitle(entry)}</p>
      {(entry.email || entry.phone) && (
        <ul className="mt-3 space-y-1.5 text-[14px]">
          {entry.email && (
            <li className="flex items-start gap-2">
              <Mail size={14} className="mt-1 shrink-0 text-lake/40" aria-hidden="true" />
              <a
                href={`mailto:${entry.email}`}
                className="min-w-0 text-lake underline decoration-lake/20 underline-offset-2 [overflow-wrap:anywhere] hover:decoration-brass"
              >
                {entry.email}
              </a>
            </li>
          )}
          {entry.phone && (
            <li className="flex items-start gap-2">
              <Phone size={14} className="mt-1 shrink-0 text-lake/40" aria-hidden="true" />
              <a
                href={`tel:${entry.phone.replace(/[^\d+]/g, '')}`}
                className="text-lake underline decoration-lake/20 underline-offset-2 hover:decoration-brass"
              >
                {entry.phone}
              </a>
            </li>
          )}
        </ul>
      )}
    </li>
  );
}

function YourListingCard({ prefs }: { prefs: MemberPreferences }) {
  const { listed, shareEmail, sharePhone } = prefs.directory;
  const shared = [shareEmail && 'email', sharePhone && 'phone'].filter(Boolean) as string[];
  return (
    <div className="mt-8 border border-lake/10 bg-white p-6 break-words">
      <h2 className="serif text-2xl text-lake">Your Listing</h2>
      {listed ? (
        <p className="mt-2 text-[15px] leading-6 text-lake/70">
          You&rsquo;re listed in the directory, marked &ldquo;You&rdquo; below.{' '}
          {shared.length > 0
            ? `Other owners can see your name, unit and ${shared.join(' and ')}.`
            : 'Other owners can see your name and unit only.'}
        </p>
      ) : (
        <p className="mt-2 text-[15px] leading-6 text-lake/70">
          You&rsquo;re not listed. Other owners won&rsquo;t see you in the directory.
        </p>
      )}
      <Link
        to="/portal/preferences#directory-listing"
        className="mt-4 inline-flex items-center gap-1.5 text-[14px] font-semibold text-brass-on-light transition hover:text-lake"
      >
        Change this in Preferences
        <ArrowRight size={14} />
      </Link>
    </div>
  );
}

export function DirectoryPage() {
  const { user } = useAuth();
  const { directory, loading } = useDirectory();
  const { preferences } = usePreferences(user?.role === 'owner' ? user.id : undefined);
  const [query, setQuery] = useState('');

  const q = query.trim().toLowerCase();
  const matches = (e: DirectoryEntry) =>
    q === '' ||
    e.displayName.toLowerCase().includes(q) ||
    e.unit.toLowerCase().includes(q) ||
    (e.staffTitle ?? '').toLowerCase().includes(q) ||
    (e.boardTitle ?? '').toLowerCase().includes(q);

  const filtered = directory.filter(matches);
  const sections = [
    { id: 'management-staff', title: 'Management Staff', entries: filtered.filter((e) => e.isStaff) },
    { id: 'board', title: 'Board', entries: filtered.filter((e) => !e.isStaff && e.isBoard) },
    { id: 'residents', title: 'Residents', entries: filtered.filter((e) => !e.isStaff && !e.isBoard) },
  ];

  return (
    <>
      <Head>
        <title>Directory | Owner Portal | Lakeside Tower</title>
        <meta name="description" content="Private directory of Lakeside Tower owners, board and management staff." />
        <meta name="robots" content="noindex, nofollow" />
      </Head>
      <PortalLayout>
        <div className="container-wide py-12">
          <PortalPageHeader
            title="Directory"
            intro="The directory is opt-in and visible only to signed-in owners."
          />

          {user?.role === 'owner' && preferences && <YourListingCard prefs={preferences} />}

          <div className="mt-8 max-w-xl">
            <label htmlFor="directory-search" className="sr-only">
              Search by name or unit
            </label>
            <div className="relative">
              <Search
                size={16}
                className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-lake/40"
                aria-hidden="true"
              />
              <input
                id="directory-search"
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search by name or unit"
                className={`${inputClass} bg-white pl-9`}
              />
            </div>
          </div>

          {loading ? (
            <p className="mt-8 text-lake/40">Loading…</p>
          ) : filtered.length === 0 ? (
            <div className="mt-8 border border-dashed border-lake/20 p-8 text-center">
              <p className="serif text-2xl text-lake">No one matches &ldquo;{query.trim()}&rdquo;.</p>
              <p className="mt-2 text-[15px] text-lake/60">
                Try part of a name, or a unit number like 402.
              </p>
            </div>
          ) : (
            sections
              .filter((s) => s.entries.length > 0)
              .map((s) => (
                <PortalSection key={s.id} id={s.id} title={s.title}>
                  <ul className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                    {s.entries.map((e) => (
                      <EntryCard key={e.id} entry={e} isYou={!!user && e.userId === user.id} />
                    ))}
                  </ul>
                </PortalSection>
              ))
          )}
        </div>
      </PortalLayout>
    </>
  );
}
