import { useState } from 'react';
import { Link } from 'react-router';

import type { StoredResult } from '@/features/results/ResultsStore';
import { friendlyApiError } from '@/services/apiError';

export function ReportSaveStatus<T>({
  result,
  onSaved,
}: {
  result: StoredResult<T>;
  onSaved: (updated: StoredResult<T>) => void;
}) {
  const [working, setWorking] = useState(false);
  const [problem, setProblem] = useState('');

  async function retry() {
    if (!result.retrySave || working) return;
    setWorking(true);
    setProblem('');
    try {
      const saved = await result.retrySave();
      if (saved.saveStatus === 'saved') onSaved(saved);
      else setProblem('History is still unavailable. Try again in a moment.');
    } catch (error) {
      setProblem(friendlyApiError(error));
    } finally {
      setWorking(false);
    }
  }

  if (result.reportId)
    return (
      <p>
        Saved to{' '}
        <Link className="link" to={`/dashboard/results/${result.reportId}`}>
          your report history
        </Link>
        .
      </p>
    );
  if (!result.retrySave) return null;

  return (
    <div className="rounded-xl border p-4">
      <p role="status">Report not saved. Your result is shown below.</p>
      <button type="button" className="link" disabled={working} onClick={() => void retry()}>
        {working ? 'Saving…' : 'Retry saving'}
      </button>
      {problem ? <p role="alert">{problem}</p> : null}
    </div>
  );
}
