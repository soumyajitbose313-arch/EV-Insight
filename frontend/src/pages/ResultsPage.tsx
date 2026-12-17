import { motion } from 'motion/react';
import { useRef, type KeyboardEvent } from 'react';
import { useSearchParams } from 'react-router';

import { PageHeader } from '@/components/layout/PageHeader';
import { ReportHistory } from '@/features/results/ReportHistory';
import { ResultsArea, type ResultKind } from '@/features/results/ResultsArea';
import { useDocumentTitle } from '@/hooks/useDocumentTitle';
import { DURATION, EASE } from '@/styles/motion';

const TABS: readonly { id: ResultKind; label: string }[] = [
  { id: 'quick', label: 'Quick' },
  { id: 'advanced', label: 'Advanced' },
];

/** History and the latest assessment, filtered by report type. */
export function ResultsPage() {
  useDocumentTitle('Results', 'Saved Quick Assessment and Advanced Analysis reports.');
  const [params, setParams] = useSearchParams();
  const tabsRef = useRef<HTMLDivElement>(null);
  const current: ResultKind = params.get('tab') === 'advanced' ? 'advanced' : 'quick';

  const select = (kind: ResultKind) => {
    setParams({ tab: kind }, { replace: true, preventScrollReset: true });
    const index = TABS.findIndex((tab) => tab.id === kind);
    tabsRef.current?.querySelectorAll('button')[index]?.focus({ preventScroll: true });
  };

  const onKeyDown = (event: KeyboardEvent) => {
    if (!['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key)) return;
    event.preventDefault();
    const next =
      event.key === 'Home'
        ? 'quick'
        : event.key === 'End'
          ? 'advanced'
          : current === 'quick'
            ? 'advanced'
            : 'quick';
    select(next);
  };

  return (
    <>
      <PageHeader
        title="Results"
        eyebrow="Report history"
        description="Open your previous assessments and predictions."
        action={
          <div
            ref={tabsRef}
            role="tablist"
            aria-label="Result type"
            className="inline-flex rounded-full border border-border bg-surface p-1"
          >
            {TABS.map((tab) => {
              const selected = tab.id === current;
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  id={`results-tab-${tab.id}`}
                  aria-selected={selected}
                  aria-controls="results-panel"
                  tabIndex={selected ? 0 : -1}
                  className={`relative isolate min-h-11 rounded-full px-6 font-bold transition-colors sm:px-8 ${selected ? 'text-accent-contrast' : 'text-muted hover:text-text'}`}
                  onClick={() => select(tab.id)}
                  onKeyDown={onKeyDown}
                >
                  {selected ? (
                    <motion.span
                      layoutId="results-highlight"
                      aria-hidden="true"
                      className="absolute inset-0 -z-10 rounded-full bg-accent"
                      transition={{ duration: DURATION.panel, ease: EASE }}
                    />
                  ) : null}
                  {tab.label}
                </button>
              );
            })}
          </div>
        }
      />
      <div role="tabpanel" id="results-panel" aria-labelledby={`results-tab-${current}`}>
        <ResultsArea key={`latest-${current}`} kind={current} />
        <ReportHistory key={`history-${current}`} kind={current} />
      </div>
    </>
  );
}
