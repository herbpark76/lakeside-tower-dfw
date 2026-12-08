import { useEffect, useState, type ReactNode } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Menu, X, LogOut, Settings, LayoutDashboard } from 'lucide-react';
import { useAuth, type PortalUser } from '../auth/AuthContext';

const PORTAL_NAV = [
  { label: 'Home', to: '/portal' },
  { label: 'Announcements', to: '/portal/announcements' },
  { label: 'Events', to: '/portal/events' },
  { label: 'Building', to: '/portal/building' },
  { label: 'Services', to: '/portal/services' },
  { label: 'Documents', to: '/portal/documents' },
  { label: 'Directory', to: '/portal/directory' },
] as const;

function DemoBanner() {
  return (
    <div className="fixed inset-x-0 top-0 z-50 bg-lake-deep px-4 py-2 text-center">
      <p className="eyebrow text-brass-on-dark">
        Demo portal — sample data only.
        <span className="hidden sm:inline"> Nothing here is real or saved to a server.</span>
      </p>
    </div>
  );
}

const ROLE_LABEL = { owner: 'Owner', board: 'Board', staff: 'Staff' } as const;

/** "Unit 402 · Owner", "Unit 901 · Board", or the staff member's title. */
function identityDetail(user: PortalUser): string {
  if (user.role === 'staff') return user.staffTitle || ROLE_LABEL.staff;
  return [user.unit, ROLE_LABEL[user.role]].filter(Boolean).join(' · ');
}

export function PortalLayout({ children }: { children: ReactNode }) {
  const { user, signOut } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const [menuOpen, setMenuOpen] = useState(false);

  const isActive = (to: string) =>
    to === '/portal'
      ? location.pathname === '/portal'
      : location.pathname.startsWith(to);

  // Links such as /portal/services/moves#awaiting-confirmation jump to that
  // section. Sections often appear only once sample data has loaded, so keep
  // looking for the target for a moment.
  useEffect(() => {
    const id = location.hash.slice(1);
    if (!id) return;
    let tries = 0;
    const timer = window.setInterval(() => {
      const el = document.getElementById(decodeURIComponent(id));
      tries += 1;
      if (el) el.scrollIntoView();
      if (el || tries >= 15) window.clearInterval(timer);
    }, 100);
    return () => window.clearInterval(timer);
  }, [location.pathname, location.hash]);

  const isStaff = user?.role === 'staff';
  const linkTone = (to: string) =>
    isActive(to) ? 'text-brass-on-light' : 'text-lake/60 hover:text-lake';

  const handleSignOut = () => {
    signOut();
    navigate('/portal/sign-in');
  };

  return (
    <div className="min-h-screen bg-cream">
      <DemoBanner />

      {/* Top bar */}
      <header className="fixed inset-x-0 top-9 z-40 border-b border-lake/10 bg-cream">
        <div className="container-wide flex h-16 items-center justify-between">
          <div className="flex min-w-0 items-center gap-6 2xl:gap-8">
            <a
              href="/"
              className="block w-28"
              aria-label="Lakeside Tower home"
            >
              <img
                src="/assets/images/logo-400.png"
                alt="The Lakeside Tower"
                className="h-auto w-full"
                width={200}
                height={50}
                loading="eager"
              />
            </a>
            <nav className="hidden items-center gap-4 xl:flex 2xl:gap-5" aria-label="Portal navigation">
              {PORTAL_NAV.map((item) => (
                <Link
                  key={item.to}
                  to={item.to}
                  className={`text-[12px] font-semibold uppercase tracking-[0.12em] transition ${
                    isActive(item.to)
                      ? 'text-brass-on-light'
                      : 'text-lake/60 hover:text-lake'
                  }`}
                >
                  {item.label}
                </Link>
              ))}
            </nav>
          </div>

          <div className="hidden min-w-0 items-center gap-4 xl:flex 2xl:gap-5">
            {user && (
              <div
                className="min-w-0 max-w-[11rem] border-l border-lake/15 pl-4 leading-tight 2xl:max-w-[15rem]"
                title={`Signed in as ${user.displayName} (${identityDetail(user)})`}
              >
                <span className="sr-only">Signed in as </span>
                <span className="block truncate text-[13px] font-semibold text-lake/85">{user.displayName}</span>
                <span className="block truncate text-[11px] text-lake/55">{identityDetail(user)}</span>
              </div>
            )}
            {isStaff && (
              <Link
                to="/portal/staff"
                className={`inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap text-[12px] font-semibold uppercase tracking-[0.12em] transition ${linkTone('/portal/staff')}`}
                title="Staff Dashboard"
              >
                <LayoutDashboard size={14} strokeWidth={1.5} aria-hidden="true" />
                Dashboard
              </Link>
            )}
            <Link
              to="/portal/preferences"
              className={`inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap text-[12px] font-semibold uppercase tracking-[0.12em] transition ${linkTone('/portal/preferences')}`}
              aria-label="Preferences"
              title="Preferences"
            >
              <Settings size={14} strokeWidth={1.5} aria-hidden="true" />
              <span className="hidden 2xl:inline">Preferences</span>
            </Link>
            <button
              onClick={handleSignOut}
              className="inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap text-[12px] font-semibold uppercase tracking-[0.12em] text-lake/60 transition hover:text-lake"
              aria-label="Sign out"
              title="Sign out"
            >
              <LogOut size={14} strokeWidth={1.5} aria-hidden="true" />
              <span className="hidden 2xl:inline">Sign out</span>
            </button>
          </div>

          <div className="flex min-w-0 items-center gap-3 xl:hidden">
            {user && (
              <span className="min-w-0 truncate text-[12px] font-semibold text-lake/70" title={user.displayName}>
                {identityDetail(user)}
              </span>
            )}
            <button
              className="shrink-0"
              onClick={() => setMenuOpen(!menuOpen)}
              aria-label={menuOpen ? 'Close menu' : 'Open menu'}
              aria-expanded={menuOpen}
            >
              {menuOpen ? <X size={22} /> : <Menu size={22} />}
            </button>
          </div>
        </div>

        {menuOpen && (
          <div className="border-t border-lake/10 bg-cream xl:hidden">
            <nav
              className="container-wide flex flex-col gap-1 py-4"
              aria-label="Mobile portal navigation"
            >
              {user && (
                <div className="mb-2 border-b border-lake/10 pb-3 break-words">
                  <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-lake/50">Signed in as</p>
                  <p className="mt-1 text-[15px] font-semibold text-lake">{user.displayName}</p>
                  <p className="text-[13px] text-lake/65">{identityDetail(user)}</p>
                </div>
              )}
              {PORTAL_NAV.map((item) => (
                <Link
                  key={item.to}
                  to={item.to}
                  onClick={() => setMenuOpen(false)}
                  className={`py-2 text-sm font-semibold uppercase tracking-[0.12em] ${
                    isActive(item.to)
                      ? 'text-brass-on-light'
                      : 'text-lake/60'
                  }`}
                >
                  {item.label}
                </Link>
              ))}
              {user && (
                <div className="mt-3 border-t border-lake/10 pt-3">
                  <div className="flex flex-wrap items-center gap-x-6 gap-y-2">
                    {isStaff && (
                      <Link
                        to="/portal/staff"
                        onClick={() => setMenuOpen(false)}
                        className={`inline-flex items-center gap-1.5 py-1 text-[12px] font-semibold uppercase tracking-[0.12em] ${
                          isActive('/portal/staff') ? 'text-brass-on-light' : 'text-lake/60'
                        }`}
                      >
                        <LayoutDashboard size={14} strokeWidth={1.5} />
                        Staff Dashboard
                      </Link>
                    )}
                    <Link
                      to="/portal/preferences"
                      onClick={() => setMenuOpen(false)}
                      className={`inline-flex items-center gap-1.5 py-1 text-[12px] font-semibold uppercase tracking-[0.12em] ${
                        isActive('/portal/preferences') ? 'text-brass-on-light' : 'text-lake/60'
                      }`}
                    >
                      <Settings size={14} strokeWidth={1.5} />
                      Preferences
                    </Link>
                    <button
                      onClick={handleSignOut}
                      className="inline-flex items-center gap-1.5 py-1 text-[12px] font-semibold uppercase tracking-[0.12em] text-lake/60"
                    >
                      <LogOut size={14} strokeWidth={1.5} />
                      Sign out
                    </button>
                  </div>
                </div>
              )}
            </nav>
          </div>
        )}
      </header>

      <main id="main" className="pt-32">
        {children}
      </main>
    </div>
  );
}
