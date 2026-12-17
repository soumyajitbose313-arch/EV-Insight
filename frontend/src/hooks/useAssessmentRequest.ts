import { useEffect, useRef, useState } from 'react';

import { normalizeApiError, type ApiProblem } from '@/services/apiError';

export function useAssessmentRequest<Payload, Result>(
  send: (payload: Payload, signal: AbortSignal) => Promise<Result>,
  onSuccess: (result: Result) => void,
) {
  const activeRequest = useRef<AbortController | null>(null);
  const [pending, setPending] = useState(false);
  const [problem, setProblem] = useState<ApiProblem | null>(null);

  // A response from a page the user has left must not navigate them back.
  useEffect(() => () => activeRequest.current?.abort(), []);

  async function submit(payload: Payload): Promise<ApiProblem | null> {
    if (activeRequest.current) return null;

    const controller = new AbortController();
    activeRequest.current = controller;
    setPending(true);
    setProblem(null);

    try {
      const result = await send(payload, controller.signal);
      if (!controller.signal.aborted) onSuccess(result);
      return null;
    } catch (error) {
      if (controller.signal.aborted) return null;
      const problem = normalizeApiError(error);
      setProblem(problem);
      return problem;
    } finally {
      activeRequest.current = null;
      if (!controller.signal.aborted) setPending(false);
    }
  }

  return { submit, pending, problem, reset: () => setProblem(null) };
}
