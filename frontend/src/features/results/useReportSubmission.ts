import { useRef } from 'react';
import { useNavigate } from 'react-router';

import type { StoredResult } from '@/features/results/ResultsStore';
import { useAssessmentRequest } from '@/hooks/useAssessmentRequest';
import { saveReport } from '@/services/reportsApi';
import type { QuickAssessmentPayload } from '@/types/requests';
import type { QuickAssessmentData } from '@/types/responses';

export function useReportSubmission(
  calculate: (
    payload: QuickAssessmentPayload,
    signal: AbortSignal,
  ) => Promise<StoredResult<QuickAssessmentData>>,
  onSuccess: (result: StoredResult<QuickAssessmentData>) => void,
) {
  const navigate = useNavigate();
  const saveKey = useRef<{ key: string; fingerprint: string } | null>(null);

  return useAssessmentRequest(
    async (
      { payload, save }: { payload: QuickAssessmentPayload; save: boolean },
      signal,
    ): Promise<StoredResult<QuickAssessmentData>> => {
      if (!save) return { ...(await calculate(payload, signal)), quickInputs: payload };

      const fingerprint = JSON.stringify(payload);
      if (saveKey.current?.fingerprint !== fingerprint) {
        saveKey.current = { key: crypto.randomUUID(), fingerprint };
      }
      const { key } = saveKey.current;
      const saved = await saveReport<QuickAssessmentData>('quick', payload, key, signal);
      return {
        ...saved,
        quickInputs: payload,
        ...(saved.saveStatus === 'failed'
          ? {
              retrySave: async () => ({
                ...(await saveReport<QuickAssessmentData>('quick', payload, key)),
                quickInputs: payload,
              }),
            }
          : {}),
      };
    },
    (result) => {
      onSuccess(result);
      void navigate(
        result.reportId
          ? `/quick-assessment/results?report=${result.reportId}`
          : '/quick-assessment/results',
      );
    },
  );
}
