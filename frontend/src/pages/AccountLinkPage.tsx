import { useEffect, useRef, useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router';

import { accountApi } from '@/features/auth/accountApi';
import { useAuth } from '@/features/auth/AuthProvider';
import { PASSWORD_MIN_LENGTH } from '@/features/auth/schemas';
import { friendlyApiError } from '@/services/apiError';

type Mode = 'confirm' | 'recover' | 'resend' | 'reset';

export function AccountLinkPage({ mode }: { mode: Mode }) {
  const { setAccount } = useAuth();
  const navigate = useNavigate();
  const [credential, setCredential] = useState(() => {
    const code = new URLSearchParams(window.location.search).get('code');
    const hash = new URLSearchParams(window.location.hash.slice(1)).get('token_hash');
    return code ? { code } : hash ? { token_hash: hash } : null;
  });
  const [waiting, setWaiting] = useState(false);
  const [passwordReady, setPasswordReady] = useState(false);
  const [message, setMessage] = useState('');
  const inFlight = useRef(false);
  const recovery = mode === 'reset';

  useEffect(() => {
    if (window.location.hash || window.location.search) {
      window.history.replaceState(window.history.state, '', window.location.pathname);
    }
  }, []);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (inFlight.current) return;
    inFlight.current = true;
    setWaiting(true);
    setMessage('');
    const form = new FormData(event.currentTarget);
    try {
      if (mode === 'recover' || mode === 'resend') {
        const response = await accountApi.requestEmail(mode, String(form.get('email')).trim());
        setMessage(response.data.message);
      } else if (credential && !passwordReady) {
        await accountApi.confirm(credential, recovery ? 'recovery' : 'email');
        setCredential(null);
        if (recovery) setPasswordReady(true);
        else await navigate('/sign-in?confirmed=1', { replace: true });
      } else if (recovery && passwordReady) {
        const password = String(form.get('password'));
        if (password !== form.get('confirmation')) {
          setMessage('The two passwords do not match.');
          return;
        }
        await accountApi.reset(password);
        setAccount(null);
        await navigate('/sign-in?reset=1', { replace: true });
      } else {
        setMessage('Request a fresh email link.');
      }
    } catch (error) {
      setMessage(friendlyApiError(error));
    } finally {
      inFlight.current = false;
      setWaiting(false);
    }
  }

  const heading = {
    confirm: 'Confirm your email',
    recover: 'Forgot password',
    resend: 'Resend confirmation',
    reset: 'Reset your password',
  }[mode];

  return (
    <main className="shell max-w-lg space-y-6 py-16">
      <h1>{heading}</h1>
      <form onSubmit={submit} className="grid gap-4">
        {mode === 'recover' || mode === 'resend' ? (
          <label className="grid gap-2">
            Email address
            <input
              name="email"
              type="email"
              autoComplete="email"
              required
              maxLength={254}
              className="rounded border p-2"
            />
          </label>
        ) : null}
        {passwordReady ? (
          <>
            <label className="grid gap-2">
              New password
              <input
                name="password"
                type="password"
                autoComplete="new-password"
                required
                minLength={PASSWORD_MIN_LENGTH}
                className="rounded border p-2"
              />
            </label>
            <label className="grid gap-2">
              Confirm new password
              <input
                name="confirmation"
                type="password"
                autoComplete="new-password"
                required
                className="rounded border p-2"
              />
            </label>
          </>
        ) : null}
        <button
          type="submit"
          disabled={waiting}
          className="rounded bg-accent px-4 py-2 font-bold text-accent-contrast"
        >
          {waiting
            ? 'Please wait…'
            : passwordReady
              ? 'Update password'
              : mode === 'recover' || mode === 'resend'
                ? 'Send email'
                : 'Continue'}
        </button>
      </form>
      {message ? <p role="status">{message}</p> : null}
      <Link className="link" to="/sign-in">
        Back to sign in
      </Link>
    </main>
  );
}
