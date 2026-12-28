import { useState, type FormEvent } from 'react';
import { Navigate } from 'react-router-dom';
import { useAuth } from '../auth/AuthContext';
import { AuthError, AuthShell, authButtonClass, authInputClass, authLinkClass } from '../components/AuthShell';

type View = 'sign-in' | 'link' | 'sent';

export function SignInPage() {
  const { user, loading, notice, signIn, sendPasswordLink } = useAuth();
  const [view, setView] = useState<View>('sign-in');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  if (user) return <Navigate to="/portal" replace />;

  const show = (next: View) => {
    setError(null);
    setPassword('');
    setView(next);
  };

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    const problem = view === 'link' ? await sendPasswordLink(email) : await signIn(email, password);
    setBusy(false);
    if (problem) setError(problem);
    else if (view === 'link') setView('sent');
  };

  if (view === 'sent') {
    return (
      <AuthShell title="Check your email">
        <p className="body-text mt-5 text-cream/80 [overflow-wrap:anywhere]">
          If {email.trim()} is on the owner list, a link to choose your password is on its way. It can take a few minutes, and it may land in your spam folder.
        </p>
        <button type="button" onClick={() => show('sign-in')} className={`${authLinkClass} mt-8`}>
          Back to sign in
        </button>
      </AuthShell>
    );
  }

  const wantsLink = view === 'link';
  const message = error ?? notice;

  return (
    <AuthShell title={wantsLink ? 'Choose a password' : 'Owner sign in'}>
      <p className="body-text mt-5 text-cream/80">
        {wantsLink
          ? 'Enter the email address the board has on file for you. We\u2019ll send you a link to choose your password.'
          : 'For invited owners, board members and building staff.'}
      </p>
      {message && <AuthError>{message}</AuthError>}
      <form onSubmit={submit} className="mt-7">
        <label className="block text-[15px] font-semibold text-cream">
          Email
          <input
            type="email"
            name="email"
            autoComplete="username"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className={authInputClass}
          />
        </label>
        {!wantsLink && (
          <label className="mt-5 block text-[15px] font-semibold text-cream">
            Password
            <input
              type="password"
              name="password"
              autoComplete="current-password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className={authInputClass}
            />
          </label>
        )}
        <button type="submit" disabled={busy || loading} className={authButtonClass}>
          {wantsLink ? (busy ? 'Sending\u2026' : 'Email me a link') : busy ? 'Signing in\u2026' : 'Sign in'}
        </button>
      </form>
      <button type="button" onClick={() => show(wantsLink ? 'sign-in' : 'link')} className={`${authLinkClass} mt-8`}>
        {wantsLink ? 'Back to sign in' : 'First time here, or forgot your password?'}
      </button>
    </AuthShell>
  );
}
