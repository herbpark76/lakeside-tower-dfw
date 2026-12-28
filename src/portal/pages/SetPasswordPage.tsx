import { useState, type FormEvent } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import { useAuth } from '../auth/AuthContext';
import { AuthError, AuthShell, authButtonClass, authInputClass } from '../components/AuthShell';

const MIN_LENGTH = 10;

/** Where the emailed link lands. The link itself signs the person in. */
export function SetPasswordPage() {
  const { user, loading, setPassword } = useAuth();
  const navigate = useNavigate();
  const [password, setValue] = useState('');
  const [again, setAgain] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  if (loading) {
    return (
      <AuthShell title="One moment">
        <p className="body-text mt-5 text-cream/80">Checking your link{'\u2026'}</p>
      </AuthShell>
    );
  }
  if (!user) return <Navigate to="/portal/sign-in" replace />;

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (password.length < MIN_LENGTH) return setError(`Please use at least ${MIN_LENGTH} characters.`);
    if (password !== again) return setError('The two passwords don\u2019t match.');
    setBusy(true);
    setError(null);
    const problem = await setPassword(password);
    setBusy(false);
    if (problem) setError(problem);
    else navigate('/portal', { replace: true });
  };

  return (
    <AuthShell title="Choose your password">
      <p className="body-text mt-5 text-cream/80">
        Welcome, {user.displayName}. Use at least {MIN_LENGTH} characters.
      </p>
      {error && <AuthError>{error}</AuthError>}
      <form onSubmit={submit} className="mt-7">
        <label className="block text-[15px] font-semibold text-cream">
          New password
          <input type="password" name="new-password" autoComplete="new-password" required value={password} onChange={(e) => setValue(e.target.value)} className={authInputClass} />
        </label>
        <label className="mt-5 block text-[15px] font-semibold text-cream">
          New password again
          <input type="password" name="confirm-password" autoComplete="new-password" required value={again} onChange={(e) => setAgain(e.target.value)} className={authInputClass} />
        </label>
        <button type="submit" disabled={busy} className={authButtonClass}>
          {busy ? 'Saving\u2026' : 'Save and continue'}
        </button>
      </form>
    </AuthShell>
  );
}
