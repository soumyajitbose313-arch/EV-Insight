import { useEffect, useState } from 'react';
import { Link } from 'react-router';

import { friendlyApiError } from '@/services/apiError';
import { listReports, type ReportKind, type ReportSummary } from '@/services/reportsApi';

export function ReportHistory({ kind }: { kind: ReportKind }) {
  const [state, setState] = useState<{
    reports: ReportSummary[];
    next_offset: number | null;
  } | null>(null);
  const [offset, setOffset] = useState(0);
  const [retry, setRetry] = useState(0);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const controller = new AbortController();
    void listReports(kind, offset, controller.signal)
      .then((page) => {
        if (controller.signal.aborted) return;
        setState((previous) => ({
          ...page,
          reports: offset && previous ? [...previous.reports, ...page.reports] : page.reports,
        }));
      })
      .catch((issue: unknown) => {
        if (!controller.signal.aborted) setError(friendlyApiError(issue));
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => controller.abort();
  }, [kind, offset, retry]);

  return (
    <section className="shell space-y-4 py-8" aria-label="Saved reports">
      <h2 className="text-2xl">Saved reports</h2>
      {error ? (
        <p role="alert">
          {error}{' '}
          <button
            type="button"
            className="link"
            onClick={() => {
              setError('');
              setLoading(true);
              setRetry((count) => count + 1);
            }}
          >
            Try again
          </button>
        </p>
      ) : null}
      {loading ? <p role="status">Loading reports…</p> : null}
      {state && state.reports.length === 0 ? <p>No saved reports of this type yet.</p> : null}
      {state?.reports.length ? (
        <ul className="space-y-2">
          {state.reports.map((report) => (
            <li
              key={report.id}
              className="flex flex-wrap items-center justify-between gap-3 rounded-xl border p-4"
            >
              <Link className="link font-bold" to={`/dashboard/results/${report.id}`}>
                {kind === 'quick' ? 'Quick Assessment' : 'Advanced SOH'} · {report.soh_percent}%
              </Link>
              <time dateTime={report.created_at}>
                {new Date(report.created_at).toLocaleString()}
              </time>
            </li>
          ))}
        </ul>
      ) : null}
      {state?.next_offset != null && !loading && !error ? (
        <button
          type="button"
          className="link"
          onClick={() => {
            setLoading(true);
            setOffset(state.next_offset ?? 0);
          }}
        >
          Load more
        </button>
      ) : null}
    </section>
  );
}
