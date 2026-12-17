import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router';

import { accountApi, type AvatarChoice } from '@/features/auth/accountApi';
import { useAuth } from '@/features/auth/AuthProvider';
import { useLogout } from '@/features/auth/useLogout';
import { friendlyApiError } from '@/services/apiError';

const avatars = [
  { id: 'battery', label: 'Battery', symbol: '🔋' },
  { id: 'bolt', label: 'Lightning', symbol: '⚡' },
  { id: 'car', label: 'Electric car', symbol: '🚗' },
  { id: 'leaf', label: 'Leaf', symbol: '🍃' },
  { id: 'wheel', label: 'Wheel', symbol: '🛞' },
] as const;

export function AvatarPicker() {
  const { account, setAccount } = useAuth();
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const active = useRef<AbortController | null>(null);
  useEffect(() => () => active.current?.abort(), []);
  if (!account) return null;

  async function selectAvatar(avatar: AvatarChoice) {
    if (active.current) return;
    const controller = new AbortController();
    active.current = controller;
    setSaving(true);
    setError('');
    try {
      const updated = await accountApi.updateAvatar(avatar, controller.signal);
      if (!controller.signal.aborted && updated.id === account?.id) setAccount(updated);
    } catch (issue) {
      if (!controller.signal.aborted) setError(friendlyApiError(issue));
    } finally {
      active.current = null;
      if (!controller.signal.aborted) setSaving(false);
    }
  }

  return (
    <div className="space-y-2">
      <p className="text-sm font-bold">Choose an avatar</p>
      <div
        role="group"
        aria-label="Avatar options"
        aria-busy={saving}
        className="flex flex-wrap gap-1"
      >
        {avatars.map(({ id, label, symbol }) => (
          <button
            type="button"
            key={id}
            aria-label={label}
            aria-pressed={(account.avatar_id ?? 'battery') === id}
            disabled={saving}
            title={label}
            onClick={() => void selectAvatar(id)}
            className="grid size-10 place-items-center rounded-full border border-border bg-surface text-lg aria-pressed:border-accent aria-pressed:bg-accent-soft"
          >
            <span aria-hidden="true">{symbol}</span>
          </button>
        ))}
      </div>
      {saving ? (
        <p role="status" className="text-sm text-muted">
          Saving avatar…
        </p>
      ) : null}
      {error ? (
        <p role="alert" className="text-sm">
          {error}
        </p>
      ) : null}
    </div>
  );
}

export function ProfileMenu() {
  const { account } = useAuth();
  const logout = useLogout();
  const menu = useRef<HTMLDetailsElement>(null);
  const summary = useRef<HTMLElement>(null);
  const visible = account !== null;
  useEffect(() => {
    if (!visible) return;
    const node = menu.current;
    function closeOutside(event: PointerEvent) {
      if (node && event.target instanceof Node && !node.contains(event.target)) node.open = false;
    }
    function closeOnEscape(event: KeyboardEvent) {
      if (event.key === 'Escape' && node?.open) {
        node.open = false;
        summary.current?.focus();
      }
    }
    document.addEventListener('pointerdown', closeOutside);
    node?.addEventListener('keydown', closeOnEscape);
    return () => {
      document.removeEventListener('pointerdown', closeOutside);
      node?.removeEventListener('keydown', closeOnEscape);
    };
  }, [visible]);
  if (!account) return null;

  const avatar = avatars.find(({ id }) => id === account.avatar_id) ?? avatars[0];
  const close = () => {
    if (menu.current) menu.current.open = false;
  };

  return (
    <details ref={menu} className="relative">
      <summary
        ref={summary}
        className="flex min-h-11 cursor-pointer list-none items-center gap-2 rounded-full border border-border bg-surface px-2 text-sm font-bold text-text [&::-webkit-details-marker]:hidden"
      >
        <span
          aria-hidden="true"
          className="grid size-7 place-items-center rounded-full bg-accent-soft"
        >
          {avatar.symbol}
        </span>
        <span className="max-w-16 truncate sm:max-w-32">
          {account.display_name || 'My account'}
        </span>
      </summary>
      <div className="absolute right-0 z-50 mt-2 w-64 max-w-[calc(100vw-2rem)] space-y-3 rounded-2xl border border-border bg-surface p-4 text-text shadow-xl">
        <div className="flex flex-wrap gap-4">
          <Link className="link" to="/dashboard" onClick={close}>
            Dashboard
          </Link>
          <Link className="link" to="/dashboard/profile" onClick={close}>
            Profile
          </Link>
        </div>
        <AvatarPicker />
        <button
          type="button"
          className="link border-t border-border pt-2"
          onClick={() => {
            close();
            void logout();
          }}
        >
          Logout
        </button>
      </div>
    </details>
  );
}
