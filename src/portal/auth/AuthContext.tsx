// Real portal accounts (Supabase Auth). Accounts are invite-only: the database refuses any
// email that is not in `invitations`, and role and unit come from there, never from the browser.

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';

export type PortalRole = 'owner' | 'board' | 'staff';

export interface PortalUser {
  id: string;
  displayName: string;
  unit: string;
  role: PortalRole;
  staffTitle?: string;
}

/** null means it worked; otherwise a message to show. */
type Outcome = Promise<string | null>;

interface AuthContextValue {
  user: PortalUser | null;
  loading: boolean;
  /** Set when a sign-in or emailed link could not be completed. */
  notice: string | null;
  signIn: (email: string, password: string) => Outcome;
  /** Emails a link for choosing a password: first visit and forgotten password alike. */
  sendPasswordLink: (email: string) => Outcome;
  setPassword: (password: string) => Outcome;
  signOut: () => Promise<void>;
}

const NO_ACCESS = 'This account doesn\u2019t have access to the portal. Please contact the front desk.';
const TRY_AGAIN = 'Something went wrong on our side. Please try again in a few minutes.';
const LINK_EXPIRED = 'That link has expired or was already used. Enter your email to get a new one.';

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

const loadClient = () => import('./supabase').then((m) => m.supabase);

type ProfileResult = PortalUser | 'no-access' | 'error';

async function loadProfile(userId: string): Promise<ProfileResult> {
  const supabase = await loadClient();
  const { data, error } = await supabase
    .from('profiles')
    .select('id, display_name, role, unit, staff_title, active')
    .eq('id', userId)
    .maybeSingle();
  if (error) return 'error';
  if (!data || !data.active) return 'no-access';
  return {
    id: data.id,
    displayName: data.display_name,
    unit: data.unit ?? '',
    role: data.role as PortalRole,
    staffTitle: data.staff_title ?? undefined,
  };
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<PortalUser | null>(null);
  const [loading, setLoading] = useState(true);
  const [notice, setNotice] = useState<string | null>(null);

  const applyUser = useCallback(async (userId: string | null): Promise<string | null> => {
    if (!userId) {
      setUser(null);
      return null;
    }
    const result = await loadProfile(userId);
    if (typeof result === 'string') {
      setUser(null);
      if (result === 'no-access') {
        const supabase = await loadClient();
        await supabase.auth.signOut({ scope: 'local' });
        return NO_ACCESS;
      }
      return TRY_AGAIN;
    }
    setUser(result);
    return null;
  }, []);

  useEffect(() => {
    let cancelled = false;
    let unsubscribe = () => {};
    // Read before the client starts: it clears the address once it has handled a link.
    const linkFailed = /[#&]error(_code)?=/.test(window.location.hash);

    (async () => {
      try {
        const supabase = await loadClient();
        const { data } = await supabase.auth.getSession();
        if (cancelled) return;
        const problem = await applyUser(data.session?.user.id ?? null);
        if (cancelled) return;
        setNotice(problem ?? (linkFailed && !data.session ? LINK_EXPIRED : null));
        const { data: listener } = supabase.auth.onAuthStateChange((event) => {
          // Signed out in another tab, or the session ended.
          if (event === 'SIGNED_OUT') {
            setUser(null);
          }
        });
        unsubscribe = () => listener.subscription.unsubscribe();
        if (cancelled) unsubscribe();
      } catch {
        if (!cancelled) setNotice(TRY_AGAIN);
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();

    return () => {
      cancelled = true;
      unsubscribe();
    };
  }, [applyUser]);

  const signIn = useCallback(async (email: string, password: string) => {
    setNotice(null);
    try {
      const supabase = await loadClient();
      const { data, error } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
      if (error) {
        if (error.status === 429) return 'Too many tries. Please wait a few minutes and try again.';
        if (error.status === 400) {
          return 'That email and password don\u2019t match. If you haven\u2019t chosen a password yet, use the link below.';
        }
        return TRY_AGAIN;
      }
      return await applyUser(data.user.id);
    } catch {
      return TRY_AGAIN;
    }
  }, [applyUser]);

  const sendPasswordLink = useCallback(async (email: string) => {
    setNotice(null);
    try {
      const supabase = await loadClient();
      const { error } = await supabase.auth.signInWithOtp({
        email: email.trim(),
        options: { emailRedirectTo: `${window.location.origin}/portal/set-password` },
      });
      if (!error) return null;
      if (error.status === 429) return 'A link was sent recently. Please wait a minute, then try again.';
      // The database refuses uninvited emails. Don't reveal who is or isn't on the list.
      if (/saving new user/i.test(error.message)) return null;
      return TRY_AGAIN;
    } catch {
      return TRY_AGAIN;
    }
  }, []);

  const setPassword = useCallback(async (password: string) => {
    try {
      const supabase = await loadClient();
      const { error } = await supabase.auth.updateUser({ password });
      if (!error) return null;
      if (error.code === 'same_password') return 'That\u2019s already your password. Please choose a different one.';
      if (error.code === 'weak_password') return 'That password is too easy to guess. Please choose a longer one.';
      return TRY_AGAIN;
    } catch {
      return TRY_AGAIN;
    }
  }, []);

  const signOut = useCallback(async () => {
    setUser(null);
    try {
      const supabase = await loadClient();
      await supabase.auth.signOut({ scope: 'local' });
    } catch {
      // Already cleared here; nothing more to do.
    }
  }, []);

  const value = useMemo(
    () => ({ user, loading, notice, signIn, sendPasswordLink, setPassword, signOut }),
    [user, loading, notice, signIn, sendPasswordLink, setPassword, signOut],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return ctx;
}
