import { createContext, useContext, useMemo, useRef, useState, type ReactNode } from 'react';

import type { QuickFormValues } from '@/features/quick-assessment/schemas';
import type { AdvancedPredictionData } from '@/services/advancedAnalysisContract';
import type { QuickAssessmentData, ResponseMeta } from '@/types/responses';

export type StoredResult<T> = { data: T; meta?: ResponseMeta };

type ResultsValue = {
  quick: StoredResult<QuickAssessmentData> | null;
  advanced: StoredResult<AdvancedPredictionData> | null;
  setQuick: (result: StoredResult<QuickAssessmentData> | null) => void;
  setAdvanced: (result: StoredResult<AdvancedPredictionData> | null) => void;
  /** What is typed into each form, so a visit to the Guide loses nothing. */
  getQuickDraft: () => QuickFormValues | null;
  setQuickDraft: (values: QuickFormValues | null) => void;
  getAdvancedDraft: () => QuickFormValues | null;
  setAdvancedDraft: (values: QuickFormValues | null) => void;
  clear: () => void;
};

const ResultsContext = createContext<ResultsValue | null>(null);

/**
 * The latest result of each kind, held in memory only (PRD §8.1): never in
 * localStorage, sessionStorage, cookies or the address. A refresh empties it.
 *
 * The Quick Assessment and Advanced Analysis forms call setQuick / setAdvanced
 * with the response when a request succeeds.
 */
export function ResultsProvider({
  children,
  initial = {},
}: {
  children: ReactNode;
  /** For tests only. */
  initial?: {
    quick?: StoredResult<QuickAssessmentData>;
    advanced?: StoredResult<AdvancedPredictionData>;
  };
}) {
  const [quick, setQuick] = useState(initial.quick ?? null);
  const [advanced, setAdvanced] = useState(initial.advanced ?? null);
  // A ref: it changes on every keystroke and nothing has to re-render for it.
  const quickDraft = useRef<QuickFormValues | null>(null);
  const advancedDraft = useRef<QuickFormValues | null>(null);
  const draft = useMemo(
    () => ({
      getQuickDraft: () => quickDraft.current,
      setQuickDraft: (values: QuickFormValues | null) => {
        quickDraft.current = values;
      },
      getAdvancedDraft: () => advancedDraft.current,
      setAdvancedDraft: (values: QuickFormValues | null) => {
        advancedDraft.current = values;
      },
    }),
    [],
  );

  const value = useMemo<ResultsValue>(
    () => ({
      quick,
      advanced,
      setQuick,
      setAdvanced,
      ...draft,
      clear: () => {
        setQuick(null);
        setAdvanced(null);
        draft.setQuickDraft(null);
        draft.setAdvancedDraft(null);
      },
    }),
    [quick, advanced, draft],
  );

  return <ResultsContext.Provider value={value}>{children}</ResultsContext.Provider>;
}

export function useResults(): ResultsValue {
  const value = useContext(ResultsContext);
  if (!value) throw new Error('useResults must be used inside ResultsProvider');
  return value;
}
