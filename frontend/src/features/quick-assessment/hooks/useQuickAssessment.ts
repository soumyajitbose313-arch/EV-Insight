import { useResults } from '@/features/results/ResultsStore';
import { useReportSubmission } from '@/features/results/useReportSubmission';
import { submitQuickAssessment } from '@/services/quickAssessmentApi';

export function useQuickAssessment() {
  const { setQuick, setQuickDraft } = useResults();
  return useReportSubmission(submitQuickAssessment, (result) => {
    setQuick(result);
    setQuickDraft(null);
  });
}
