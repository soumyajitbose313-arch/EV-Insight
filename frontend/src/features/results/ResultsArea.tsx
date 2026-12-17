import type { ReactNode } from 'react';

import { ButtonLink } from '@/components/ui/Button';
import { ArrowIcon } from '@/components/ui/Icon';
import { BatchDashboard } from '@/features/results/BatchDashboard';
import { AdvancedResultView, ExperimentalNotice } from '@/features/results/AdvancedResultView';
import { QuickResultView } from '@/features/results/QuickResultView';
import { ReportSaveStatus } from '@/features/results/ReportSaveStatus';
import { useResults } from '@/features/results/ResultsStore';

export type ResultKind = 'quick' | 'advanced';

const EMPTY: Record<ResultKind, { title: string; to: string; action: string }> = {
  quick: {
    title: 'No Quick Assessment result yet',
    to: '/quick-assessment',
    action: 'Go to Quick Assessment',
  },
  advanced: {
    title: 'No Advanced Analysis result yet',
    to: '/advanced-analysis',
    action: 'Go to Advanced Analysis',
  },
};

export function EmptyResult({ kind }: { kind: ResultKind }) {
  const empty = EMPTY[kind];
  return (
    <div className="result-panel space-y-3 p-6 sm:p-8">
      <h2 className="text-2xl">{empty.title}</h2>
      <p className="max-w-2xl text-muted">
        Find previously saved assessments in the dashboard Results page.
      </p>
      <ButtonLink to={empty.to}>
        {empty.action} <ArrowIcon />
      </ButtonLink>
    </div>
  );
}

/** The latest result of one kind, or its empty state, then the three reserved sections. */
export function ResultsArea({ kind }: { kind: ResultKind }) {
  const { quick, advanced, batch, setQuick, setAdvanced } = useResults();

  let body: ReactNode;
  if (kind === 'quick') {
    body = quick ? (
      <>
        <ReportSaveStatus result={quick} onSaved={setQuick} />
        <QuickResultView result={quick} />
      </>
    ) : (
      <EmptyResult kind="quick" />
    );
  } else if (batch) {
    body = <BatchDashboard run={batch} />;
  } else {
    body = advanced ? (
      <>
        <ReportSaveStatus result={advanced} onSaved={setAdvanced} />
        <AdvancedResultView result={advanced} />
      </>
    ) : (
      <div className="space-y-6">
        <ExperimentalNotice />
        <EmptyResult kind="advanced" />
      </div>
    );
  }

  return (
    <div className="results-zone">
      <div className="shell space-y-12 py-10 sm:py-14">{body}</div>
    </div>
  );
}
