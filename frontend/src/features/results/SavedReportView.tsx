import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router';

import { AdvancedResultView } from '@/features/results/AdvancedResultView';
import { QuickResultView } from '@/features/results/QuickResultView';
import { friendlyApiError } from '@/services/apiError';
import { deleteReport, getReport, type SavedReport } from '@/services/reportsApi';

export function SavedReportView({ id }: { id: string }) {
  const navigate = useNavigate();
  const [report, setReport] = useState<SavedReport | null>(null);
  const [error, setError] = useState('');
  const [deleting, setDeleting] = useState(false);
  const [confirming, setConfirming] = useState(false);

  useEffect(() => {
    const controller = new AbortController();
    void getReport(id, controller.signal)
      .then((saved) => {
        if (!controller.signal.aborted) setReport(saved);
      })
      .catch((issue: unknown) => {
        if (!controller.signal.aborted) setError(friendlyApiError(issue));
      });
    return () => controller.abort();
  }, [id]);

  async function removeReport() {
    if (!report || deleting) return;
    setDeleting(true);
    setError('');
    try {
      await deleteReport(id);
      await navigate(`/dashboard/results?tab=${report.kind}`, { replace: true });
    } catch (issue) {
      setError(friendlyApiError(issue));
      setDeleting(false);
    }
  }

  return (
    <section className="shell space-y-6 py-10">
      <Link className="link" to={`/dashboard/results?tab=${report?.kind ?? 'quick'}`}>
        Back to results
      </Link>
      {error ? <p role="alert">{error}</p> : null}
      {!report && !error ? <p role="status">Loading report…</p> : null}
      {report ? (
        <>
          <p>
            Saved on{' '}
            <time dateTime={report.created_at}>{new Date(report.created_at).toLocaleString()}</time>
          </p>
          {report.kind === 'quick' ? (
            <QuickResultView
              result={{
                data: report.result,
                ...(report.inputs ? { quickInputs: report.inputs } : {}),
              }}
            />
          ) : (
            <AdvancedResultView result={{ data: report.result }} />
          )}
          {confirming ? (
            <div role="group" aria-label="Delete this report?" className="flex flex-wrap gap-4">
              <p>Delete this saved report?</p>
              <button
                type="button"
                className="link"
                disabled={deleting}
                onClick={() => void removeReport()}
              >
                {deleting ? 'Deleting…' : 'Confirm delete'}
              </button>
              <button
                type="button"
                className="link"
                disabled={deleting}
                onClick={() => setConfirming(false)}
              >
                Cancel
              </button>
            </div>
          ) : (
            <button type="button" className="link" onClick={() => setConfirming(true)}>
              Delete report
            </button>
          )}
        </>
      ) : null}
    </section>
  );
}
