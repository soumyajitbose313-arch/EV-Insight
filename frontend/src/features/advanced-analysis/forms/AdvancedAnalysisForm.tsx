import { useEffect, useState } from 'react';

import { NumberForm } from '@/components/forms/NumberForm';
import { useAdvancedPrediction } from '@/features/advanced-analysis/hooks/useAdvancedPrediction';
import { FIELDS } from '@/features/quick-assessment/forms/QuickAssessmentForm';
import {
  EMPTY_VALUES,
  quickFormSchema,
  type QuickFormValues,
} from '@/features/quick-assessment/schemas';
import { useResults } from '@/features/results/ResultsStore';

/** Shown while the request runs. No percentage: nothing here knows how far along it is. */
function Waiting() {
  const [slow, setSlow] = useState(false);

  useEffect(() => {
    const timer = setTimeout(() => setSlow(true), 4000);
    return () => clearTimeout(timer);
  }, []);

  return (
    <div className="flex items-center gap-3 text-sm text-muted">
      <svg
        aria-hidden="true"
        data-testid="waiting-animation"
        viewBox="0 0 24 24"
        className="size-6 shrink-0 animate-[spin_2.8s_linear_infinite] text-accent-strong motion-reduce:animate-none"
        fill="none"
        stroke="currentColor"
        strokeWidth="2.5"
      >
        <path d="M12 3a9 9 0 1 1-9 9" strokeLinecap="round" />
      </svg>
      <div>
        <p>Analysing, this can take a little while</p>
        {slow ? <p>The server may be waking up, please wait.</p> : null}
      </div>
    </div>
  );
}

export function AdvancedAnalysisForm() {
  const { getAdvancedDraft, setAdvancedDraft } = useResults();
  const { submit, pending, problem, reset } = useAdvancedPrediction();
  const [initial] = useState(() => getAdvancedDraft() ?? EMPTY_VALUES);

  return (
    <NumberForm<QuickFormValues>
      name="Advanced Analysis"
      fields={FIELDS}
      schema={quickFormSchema}
      initial={initial}
      onDraft={setAdvancedDraft}
      submit={submit}
      pending={pending}
      problem={problem}
      reset={reset}
      submitLabel="Run analysis"
      pendingLabel="Running"
      waiting={<Waiting />}
      notice={
        <p className="rounded-xl border border-accent bg-accent-soft p-4 text-sm font-bold">
          Experimental. Trained on synthetic data, not validated on real vehicles.
        </p>
      }
      guideLabel="Guide"
      unavailable={{
        message: 'Advanced Analysis is unavailable right now',
        to: '/quick-assessment',
        action: 'Go to Quick Assessment',
      }}
    />
  );
}
