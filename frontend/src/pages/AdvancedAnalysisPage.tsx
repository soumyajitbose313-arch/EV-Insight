import { PageContainer } from '@/components/layout/PageContainer';
import { PageHeader } from '@/components/layout/PageHeader';
import { ButtonLink } from '@/components/ui/Button';
import { AdvancedCsvForm } from '@/features/advanced-analysis/forms/AdvancedCsvForm';
import { useDocumentTitle } from '@/hooks/useDocumentTitle';

export function AdvancedAnalysisPage() {
  useDocumentTitle('Advanced Battery Analysis');

  return (
    <>
      <PageHeader
        title="Advanced Battery Analysis"
        eyebrow="Experimental"
        description="Upload pack measurements to get one model-estimated state of health for each observation."
        action={
          <ButtonLink to="/" className="min-h-11 px-5 py-2 text-sm">
            Back to Home
          </ButtonLink>
        }
      />
      <PageContainer>
        <AdvancedCsvForm />
      </PageContainer>
    </>
  );
}
