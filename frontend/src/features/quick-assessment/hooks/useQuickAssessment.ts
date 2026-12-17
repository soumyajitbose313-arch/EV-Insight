import { useCallback, useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router';

import { useResults } from '@/features/results/ResultsStore';
import { normalizeApiError, type ApiProblem } from '@/services/apiError';
import { submitQuickAssessment } from '@/services/quickAssessmentApi';
import type { QuickAssessmentPayload } from '@/types/requests';

/**
 * Sends one Quick Assessment at a time. A success goes to the in-memory store and
 * opens the results page. Nothing is cached, stored or logged.
 */
export function useQuickAssessment() {
  const navigate = useNavigate();
  const { setQuick, setQuickDraft } = useResults();
  const request = useRef<AbortController | null>(null);
  const [pending, setPending] = useState(false);
  const [problem, setProblem] = useState<ApiProblem | null>(null);

  // Leaving the page cancels the request, so a late answer cannot move the user.
  useEffect(() => () => request.current?.abort(), []);

  const submit = useCallback(
    async (payload: QuickAssessmentPayload): Promise<ApiProblem | null> => {
      if (request.current) return null;
      const controller = new AbortController();
      request.current = controller;
      setPending(true);
      setProblem(null);

      try {
        const result = await submitQuickAssessment(payload, controller.signal);
        if (controller.signal.aborted) return null;
        setQuick(result);
        setQuickDraft(null);
        void navigate('/quick-assessment/results');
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
    [navigate, setQuick, setQuickDraft],
  );

  const reset = useCallback(() => setProblem(null), []);

  return { submit, pending, problem, reset };
}
