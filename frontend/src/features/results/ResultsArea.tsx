import type { ReactNode } from 'react';

import { PackExplorerSlot } from '@/components/results/PackExplorerSlot';
import { ResultAnalysisPanel } from '@/components/results/ResultAnalysisPanel';
import { ResultCharts } from '@/components/results/ResultCharts';
import { ButtonLink } from '@/components/ui/Button';
import { ArrowIcon } from '@/components/ui/Icon';
import { AdvancedResultView, ExperimentalNotice } from '@/features/results/AdvancedResultView';
import { QuickResultView } from '@/features/results/QuickResultView';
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
        Results are kept in this browser tab only while it is open. They are never saved, so after a
        refresh or a logout this page is empty.
      </p>
      <ButtonLink to={empty.to}>
        {empty.action} <ArrowIcon />
      </ButtonLink>
    </div>
  );
}

/** The latest result of one kind, or its empty state, then the three reserved sections. */
export function ResultsArea({ kind }: { kind: ResultKind }) {
  const { quick, advanced } = useResults();

  let body: ReactNode;
  if (kind === 'quick') {
    body = quick ? <QuickResultView result={quick} /> : <EmptyResult kind="quick" />;
  } else {
    body = advanced ? (
      <AdvancedResultView result={advanced} />
    ) : (
      <div className="space-y-6">
        <ExperimentalNotice />
        <EmptyResult kind="advanced" />
      </div>
    );
  }

  return (
    <div className="results-zone">
      <div className="shell space-y-12 py-10 sm:py-14">
        {body}
        {/* Reserved sections. None of them makes a request. BACKEND CONNECTS HERE. */}
        <ResultAnalysisPanel status="unavailable" />
        <ResultCharts series={undefined} />
        <PackExplorerSlot />
      </div>
    </div>
  );
}
