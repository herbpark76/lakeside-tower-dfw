import { useState } from 'react';
import { Head } from 'vite-react-ssg';
import { FileText, Search, Download } from 'lucide-react';
import { PortalLayout } from '../components/PortalLayout';
import { PortalPageHeader, FilterPills } from '../components/PortalUI';
import { inputClass } from '../components/formStyles';
import { useDocuments } from '../data/hooks';
import { formatDateLong } from '../lib/dates';
import type { DocumentCategory, PortalDocument } from '../data/types';

const CATEGORY_FILTERS: { value: DocumentCategory | 'All'; label: string }[] = [
  { value: 'All', label: 'All' },
  { value: 'Governing Documents', label: 'Governing Documents' },
  { value: 'Meetings', label: 'Meetings' },
  { value: 'Safety & Emergency', label: 'Safety & Emergency' },
  { value: 'Projects', label: 'Projects' },
  { value: 'Financials', label: 'Financials' },
  { value: 'Forms', label: 'Forms' },
];

function DocumentRow({ doc }: { doc: PortalDocument }) {
  return (
    <li className="flex flex-col gap-4 border border-lake/10 bg-white p-5 break-words sm:flex-row sm:items-center sm:justify-between">
      <div className="flex min-w-0 gap-4">
        <FileText size={22} strokeWidth={1.5} className="mt-1 shrink-0 text-brass-on-light" aria-hidden="true" />
        <div className="min-w-0">
          <h2 className="serif text-xl leading-snug text-lake">{doc.title}</h2>
          <p className="mt-1 text-[14px] text-lake/60">
            {doc.category} · {formatDateLong(doc.date)} · {doc.fileSizeLabel}
          </p>
          {(doc.isLivingDocument || doc.relatedMeetingId) && (
            <div className="mt-2 flex flex-wrap gap-2">
              {doc.isLivingDocument && (
                <span className="inline-flex items-center rounded-full border border-green-600/20 bg-green-50 px-2.5 py-0.5 text-[12px] font-semibold text-green-700">
                  Living Document
                  {doc.updatedAt && <> · updated {formatDateLong(doc.updatedAt)}</>}
                </span>
              )}
              {doc.relatedMeetingId && (
                <span className="inline-flex items-center rounded-full border border-brass/30 bg-brass/10 px-2.5 py-0.5 text-[12px] font-semibold text-brass-on-light">
                  From the Town Hall
                </span>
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

export function DocumentsPage() {
  const { documents, loading } = useDocuments();
  const [category, setCategory] = useState<DocumentCategory | 'All'>('All');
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
                  <DocumentRow key={d.id} doc={d} />
                ))}
              </ul>
            </>
          )}
        </div>
      </PortalLayout>
    </>
  );
}
