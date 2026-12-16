import { PageHeader } from '@/components/layout/PageHeader';
import { ResultsArea } from '@/features/results/ResultsArea';
import { useDocumentTitle } from '@/hooks/useDocumentTitle';

export function AdvancedResultsPage() {
  useDocumentTitle(
    'Advanced Analysis Results',
    'The latest experimental Advanced Analysis predictions, from a model trained on synthetic data.',
  );

  return (
    <>
      <PageHeader title="Advanced Analysis Results" eyebrow="Experimental" />
      <ResultsArea kind="advanced" />
    </>
  );
}
