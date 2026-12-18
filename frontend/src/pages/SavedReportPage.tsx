import { useParams } from 'react-router';

import { PageHeader } from '@/components/layout/PageHeader';
import { SavedReportView } from '@/features/results/SavedReportView';
import { useDocumentTitle } from '@/hooks/useDocumentTitle';

export function SavedReportPage() {
  const { reportId } = useParams();
  useDocumentTitle('Saved report');
  return (
    <>
      <PageHeader title="Saved report" />
      {reportId ? <SavedReportView key={reportId} id={reportId} /> : null}
    </>
  );
}
