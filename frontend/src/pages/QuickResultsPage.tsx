import { PageHeader } from '@/components/layout/PageHeader';
import { ResultsArea } from '@/features/results/ResultsArea';
import { useDocumentTitle } from '@/hooks/useDocumentTitle';

export function QuickResultsPage() {
  useDocumentTitle(
    'Quick Assessment Results',
    'The latest Quick Assessment result, shown as the backend returned it.',
  );

  return (
    <>
      <PageHeader title="Quick Assessment Results" eyebrow="Capacity-based estimate" />
      <ResultsArea kind="quick" />
    </>
  );
}
