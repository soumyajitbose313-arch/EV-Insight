import { useCallback, useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router';

import type { QuickFormValues } from '@/features/quick-assessment/schemas';
import { useResults } from '@/features/results/ResultsStore';
import { requestPrediction } from '@/services/advancedAnalysisApi';
import { normalizeApiError, type ApiProblem } from '@/services/apiError';

/**
 * Sends one prediction request at a time. A success goes to the in-memory store
 * and opens the results page. Nothing is cached, stored or logged.
 */
export function useAdvancedPrediction() {
  const navigate = useNavigate();
  const { setAdvanced, setAdvancedDraft } = useResults();
  const request = useRef<AbortController | null>(null);
  const [pending, setPending] = useState(false);
  const [problem, setProblem] = useState<ApiProblem | null>(null);

  // Leaving the page cancels the request, so a late answer cannot move the user.
  useEffect(() => () => request.current?.abort(), []);

  const submit = useCallback(
    async (values: QuickFormValues): Promise<ApiProblem | null> => {
      if (request.current) return null;
      const controller = new AbortController();
      request.current = controller;
      setPending(true);
      setProblem(null);

      try {
        const result = await requestPrediction(values, controller.signal);
        if (controller.signal.aborted) return null;
        setAdvanced(result);
        setAdvancedDraft(null);
        void navigate('/advanced-analysis/results');
        return null;
      } catch (error) {
        if (controller.signal.aborted) return null;
        const found = normalizeApiError(error);
        setProblem(found);
        return found;
      } finally {
        request.current = null;
        if (!controller.signal.aborted) setPending(false);
      }
    },
    [navigate, setAdvanced, setAdvancedDraft],
  );

  const reset = useCallback(() => setProblem(null), []);

  return { submit, pending, problem, reset };
}
