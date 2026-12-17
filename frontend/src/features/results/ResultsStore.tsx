import { createContext, useContext, useMemo, useRef, useState, type ReactNode } from 'react';

import type { CsvRun } from '@/features/advanced-analysis/csv';
import type { QuickFormValues } from '@/features/quick-assessment/schemas';
import type { QuickAssessmentPayload } from '@/types/requests';
import type { AdvancedPredictionData, QuickAssessmentData, ResponseMeta } from '@/types/responses';

export type StoredResult<T> = {
  data: T;
  meta?: ResponseMeta;
  reportId?: string | null;
  saveStatus?: 'saved' | 'failed';
  quickInputs?: QuickAssessmentPayload;
  retrySave?: () => Promise<StoredResult<T>>;
};

type ResultsValue = {
  quick: StoredResult<QuickAssessmentData> | null;
  advanced: StoredResult<AdvancedPredictionData> | null;
  batch: CsvRun | null;
  setQuick: (result: StoredResult<QuickAssessmentData> | null) => void;
  setAdvanced: (result: StoredResult<AdvancedPredictionData> | null) => void;
  setBatch: (batch: CsvRun | null) => void;
  getQuickDraft: () => QuickFormValues | null;
  setQuickDraft: (values: QuickFormValues | null) => void;
  clear: () => void;
};

const ResultsContext = createContext<ResultsValue | null>(null);

export function ResultsProvider({
  children,
  initial = {},
}: {
  children: ReactNode;
  /** For tests that start on a result page. */
  initial?: {
    quick?: StoredResult<QuickAssessmentData>;
    advanced?: StoredResult<AdvancedPredictionData>;
    batch?: CsvRun;
  };
}) {
  const [quick, setQuick] = useState(initial.quick ?? null);
  const [advanced, setAdvanced] = useState(initial.advanced ?? null);
  const [batch, setBatch] = useState(initial.batch ?? null);
  const quickDraft = useRef<QuickFormValues | null>(null);

  const value = useMemo<ResultsValue>(
    () => ({
      quick,
      advanced,
      batch,
      setQuick,
      setAdvanced,
      setBatch,
      getQuickDraft: () => quickDraft.current,
      setQuickDraft: (values) => {
        quickDraft.current = values;
      },
      clear: () => {
        setQuick(null);
        setAdvanced(null);
        setBatch(null);
        quickDraft.current = null;
      },
    }),
    [quick, advanced, batch],
  );

  return <ResultsContext.Provider value={value}>{children}</ResultsContext.Provider>;
}

export function useResults(): ResultsValue {
  const value = useContext(ResultsContext);
  if (!value) throw new Error('useResults must be used inside ResultsProvider');
  return value;
}
