import { Icon } from '@/components/ui/Icon';
import { useApiHealth } from '@/hooks/useApiHealth';

type Status = 'ok' | 'off' | 'unknown';

const icons = {
  ok: <path d="m5 12 5 5 9-10" />,
  off: <path d="M6 6l12 12M18 6 6 18" />,
  unknown: <path d="M9 9a3 3 0 1 1 4 2.8c-.7.4-1 .9-1 1.7M12 17.5v.1" />,
};

function Item({ name, status, text }: { name: string; status: Status; text: string }) {
  return (
    <div className="flex items-center gap-3">
      <span className="flex size-9 items-center justify-center rounded-full border border-muted">
        <Icon>{icons[status]}</Icon>
      </span>
      <div>
        <dt className="text-sm text-muted">{name}</dt>
        <dd className="font-bold">{text}</dd>
      </div>
    </div>
  );
}

/** The API and the ML model are reported separately; a failed check is "unknown". */
export function ApiStatusIndicator() {
  const { status, mlAvailable, loading, refetch } = useApiHealth();
  const mlStatus = mlAvailable === null ? 'unknown' : mlAvailable ? 'ok' : 'off';
  const mlText = { ok: 'Available', off: 'Unavailable', unknown: 'Status unknown' }[mlStatus];

  return (
    <div className="card flex flex-wrap items-center gap-x-12 gap-y-5 p-6">
      <dl aria-live="polite" className="flex flex-wrap gap-x-12 gap-y-5">
        <Item
          name="API"
          status={loading || status === 'unknown' ? 'unknown' : 'ok'}
          text={loading ? 'Checking' : status === 'online' ? 'Online' : 'Status unknown'}
        />
        <Item
          name="Advanced Analysis model"
          status={loading ? 'unknown' : mlStatus}
          text={loading ? 'Checking' : mlText}
        />
      </dl>
      <button
        type="button"
        className="h-11 rounded-full border border-muted px-5 text-sm font-bold transition-colors hover:border-accent disabled:text-muted sm:ml-auto"
        disabled={loading}
        onClick={refetch}
      >
        Check again
      </button>
      <p className="w-full text-sm text-muted">
        Quick Assessment does not use the Advanced Analysis model.
      </p>
    </div>
  );
}
