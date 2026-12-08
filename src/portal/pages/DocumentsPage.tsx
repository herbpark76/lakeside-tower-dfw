import { useState } from 'react';
import { Head } from 'vite-react-ssg';
import { Link, useSearchParams } from 'react-router-dom';
import { Search, ArrowRight } from 'lucide-react';
import { PortalLayout } from '../components/PortalLayout';
import { PortalPageHeader, FilterPills } from '../components/PortalUI';
import { inputClass } from '../components/formStyles';
import { useDocuments, useMeetings } from '../data/hooks';
import { DocumentRow } from '../components/DocumentRow';
import type { DocumentCategory } from '../data/types';

const CATEGORY_FILTERS: { value: DocumentCategory | 'All'; label: string }[] = [
  { value: 'All', label: 'All' },
  { value: 'Governing Documents', label: 'Governing Documents' },
  { value: 'Meetings', label: 'Meetings' },
  { value: 'Safety & Emergency', label: 'Safety & Emergency' },
  { value: 'Projects', label: 'Projects' },
  { value: 'Financials', label: 'Financials' },
  { value: 'Forms', label: 'Forms' },
];

export function DocumentsPage() {
  const { documents, loading } = useDocuments();
  const { meetings } = useMeetings();
  const [params] = useSearchParams();
  // ?category=Forms (e.g. from Renovation Requests) opens with that category selected.
  const fromLink = CATEGORY_FILTERS.find((c) => c.value === params.get('category'))?.value;
  const [category, setCategory] = useState<DocumentCategory | 'All'>(fromLink ?? 'All');
  const [query, setQuery] = useState('');

  const q = query.trim().toLowerCase();
  const filtered = documents.filter(
    (d) =>
      (category === 'All' || d.category === category) &&
      (q === '' || d.title.toLowerCase().includes(q)),
  );

  return (
    <>
      <Head>
        <title>Documents | Owner Portal | Lakeside Tower</title>
        <meta name="description" content="Association documents, meeting materials and forms for Lakeside Tower owners." />
        <meta name="robots" content="noindex, nofollow" />
      </Head>
      <PortalLayout>
        <div className="container-wide py-12">
          <PortalPageHeader
            title="Documents"
            intro="Governing documents, meeting materials, safety plans, financials and forms. Newest first."
          />

          <Link
            to="/portal/documents/meetings"
            className="mt-6 flex items-center justify-between gap-4 border border-lake/10 bg-white px-5 py-4 break-words transition hover:border-brass"
          >
            <span>
              <span className="serif block text-2xl text-lake">Meetings</span>
              <span className="block text-[14px] text-lake/60">
                Board meetings, town halls and the annual meeting: agendas, recaps and their documents.
              </span>
            </span>
            <ArrowRight size={18} className="shrink-0 text-brass-on-light" />
          </Link>

          <div className="mt-8 max-w-xl">
            <label htmlFor="doc-search" className="sr-only">
              Search documents by title
            </label>
            <div className="relative">
              <Search
                size={16}
                className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-lake/40"
                aria-hidden="true"
              />
              <input
                id="doc-search"
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search by title"
                className={`${inputClass} bg-white pl-9`}
              />
            </div>
          </div>

          <FilterPills
            label="Filter documents by category"
            options={CATEGORY_FILTERS}
            value={category}
            onChange={setCategory}
          />

          {loading ? (
            <p className="mt-8 text-lake/40">Loading…</p>
          ) : filtered.length === 0 ? (
            <div className="mt-8 border border-dashed border-lake/20 p-8 text-center">
              <p className="serif text-2xl text-lake">No documents match.</p>
              <p className="mt-2 text-[15px] text-lake/60">
                Try a different word, or choose &ldquo;All&rdquo; categories.
              </p>
              {(q || category !== 'All') && (
                <button
                  type="button"
                  onClick={() => {
                    setQuery('');
                    setCategory('All');
                  }}
                  className="mt-4 text-[13px] font-semibold text-brass-on-light hover:text-lake"
                >
                  Clear search and filters
                </button>
              )}
            </div>
          ) : (
            <>
              <p className="mt-8 text-[14px] text-lake/60" aria-live="polite">
                Showing {filtered.length} of {documents.length} documents
              </p>
              <ul className="mt-3 space-y-3">
                {filtered.map((d) => (
                  <DocumentRow
                    key={d.id}
                    doc={d}
                    headingLevel="h2"
                    meeting={meetings.find((m) => m.id === d.relatedMeetingId)}
                  />
                ))}
              </ul>
            </>
          )}
        </div>
      </PortalLayout>
    </>
  );
}
