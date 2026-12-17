import { Icon } from '@/components/ui/Icon';
import { useAuth } from '@/features/auth/AuthProvider';

/** One-off message from sign in or sign up, held in memory. */
export function AuthNotice() {
  const { notice, setNotice } = useAuth();
  if (!notice) return null;

  return (
    <div
      role="status"
      className="flex flex-wrap items-center gap-3 rounded-xl border border-accent bg-accent-soft p-4"
    >
      <Icon className="size-5 text-accent-strong">
        <circle cx="12" cy="12" r="9" />
        <path d="M12 11v5M12 8v.1" />
      </Icon>
      <p className="flex-1 font-bold">{notice}</p>
      <button
        type="button"
        className="link min-h-11 text-sm font-bold"
        onClick={() => setNotice(null)}
      >
        Dismiss
      </button>
    </div>
  );
}
