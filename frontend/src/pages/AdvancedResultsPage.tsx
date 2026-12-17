import { useSearchParams } from 'react-router';

import { PageHeader } from '@/components/layout/PageHeader';
import { SavedReportView } from '@/features/results/SavedReportView';
import { useResults } from '@/features/results/ResultsStore';
import { ResultsArea } from '@/features/results/ResultsArea';
import { useDocumentTitle } from '@/hooks/useDocumentTitle';

export function AdvancedResultsPage() {
  const [params] = useSearchParams();
  const reportId = params.get('report');
  const { advanced } = useResults();
  useDocumentTitle(
    'Advanced Analysis Results',
    'The latest experimental Advanced Analysis predictions, from a model trained on synthetic data.',
  );

  return (
    <>
      <PageHeader title="Advanced Analysis Results" eyebrow="Experimental" />
      {reportId && advanced?.reportId !== reportId ? (
        <SavedReportView key={reportId} id={reportId} />
      ) : (
        <ResultsArea kind="advanced" />
      )}
    </>
  );
}
