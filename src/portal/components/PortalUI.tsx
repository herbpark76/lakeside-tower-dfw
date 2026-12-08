import type { ReactNode } from 'react';

/** Page heading shared by portal pages: "Owner Portal" eyebrow + serif title. */
export function PortalPageHeader({ title, intro }: { title: string; intro?: ReactNode }) {
  return (
    <>
      <p className="eyebrow text-brass-on-light">Owner Portal</p>
      <h1 className="display-4 serif mt-4 text-lake">{title}</h1>
      {intro && <p className="body-text mt-4 break-words text-lake/60">{intro}</p>}
    </>
  );
}

/** Full-width page section with a serif, title-case heading. */
export function PortalSection({
  id,
  title,
  intro,
  children,
}: {
  id: string;
  title: string;
  intro?: ReactNode;
  children: ReactNode;
}) {
  return (
    <section
      id={id}
      aria-labelledby={`${id}-heading`}
      className="mt-14 scroll-mt-36 border-t border-lake/10 pt-10"
    >
      <h2 id={`${id}-heading`} className="serif text-3xl leading-tight text-lake">
        {title}
      </h2>
      {intro && <p className="body-text mt-3 break-words text-lake/60">{intro}</p>}
      {children}
    </section>
  );
}

/** Filter pills, styled like the Announcements category filter. */
export function FilterPills<T extends string>({
  options,
  value,
  onChange,
  label,
}: {
  options: { value: T; label: string }[];
  value: T;
  onChange: (value: T) => void;
  label: string;
}) {
  return (
    <div className="mt-6 flex flex-wrap gap-2" role="group" aria-label={label}>
      {options.map((opt) => (
        <button
          key={opt.value}
          type="button"
          onClick={() => onChange(opt.value)}
          aria-pressed={value === opt.value}
          className={`px-4 py-2 text-[12px] font-semibold uppercase tracking-[0.12em] transition ${
            value === opt.value
              ? 'bg-lake text-cream'
              : 'border border-lake/15 text-lake/60 hover:border-brass hover:text-lake'
          }`}
        >
          {opt.label}
        </button>
      ))}
    </div>
  );
}
