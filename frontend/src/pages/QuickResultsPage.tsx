import { useSearchParams } from 'react-router';

import { PageHeader } from '@/components/layout/PageHeader';
import { SavedReportView } from '@/features/results/SavedReportView';
import { useResults } from '@/features/results/ResultsStore';
import { ResultsArea } from '@/features/results/ResultsArea';
import { useDocumentTitle } from '@/hooks/useDocumentTitle';

export function QuickResultsPage() {
  const [params] = useSearchParams();
  const reportId = params.get('report');
  const { quick } = useResults();
  useDocumentTitle(
    'Quick Assessment Results',
    'The latest Quick Assessment result, shown as the backend returned it.',
  );

  return (
    <>
      <PageHeader title="Quick Assessment Results" eyebrow="Capacity-based estimate" />
      {reportId && quick?.reportId !== reportId ? (
        <SavedReportView key={reportId} id={reportId} />
      ) : (
        <ResultsArea kind="quick" />
      )}
    </>
  );
}
