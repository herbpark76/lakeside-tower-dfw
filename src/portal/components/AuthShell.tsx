import { type ReactNode } from 'react';
import { Head } from 'vite-react-ssg';

export const authInputClass =
  'mt-2 w-full border border-cream/45 bg-transparent px-4 py-3.5 text-[16px] text-cream outline-none focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cream';
export const authButtonClass =
  'mt-7 w-full bg-brass-on-dark px-6 py-4 text-[16px] font-semibold text-lake-deep transition hover:brightness-110 disabled:opacity-60';
export const authLinkClass = 'text-[15px] text-cream underline underline-offset-4';

export function AuthError({ children }: { children: ReactNode }) {
  return <p role="alert" className="mt-5 text-[15px] leading-6 text-[#F0B7A4]">{children}</p>;
}

/** Frame shared by the sign-in and choose-a-password pages. */
export function AuthShell({ title, children }: { title: string; children: ReactNode }) {
  return (
    <>
      <Head>
        <title>{`${title} | Lakeside Tower`}</title>
        <meta name="robots" content="noindex, nofollow" />
      </Head>
      <div className="flex min-h-screen items-center justify-center bg-lake-deep px-6 py-12">
        <main id="main" className="w-full max-w-[400px]">
          <a href="/" className="mb-12 block w-44 brightness-0 invert" aria-label="Lakeside Tower home">
            <img src="/assets/images/logo-400.png" alt="The Lakeside Tower" className="h-auto w-full" width={200} height={50} />
          </a>
          <h1 className="serif text-[44px] leading-[1.05] text-cream">{title}</h1>
          {children}
        </main>
      </div>
    </>
  );
}
