import { InputGuide } from '@/components/forms/InputGuide';
import { PageContainer } from '@/components/layout/PageContainer';
import { PageHeader } from '@/components/layout/PageHeader';
import { AdvancedAnalysisForm } from '@/features/advanced-analysis/forms/AdvancedAnalysisForm';
import { useDocumentTitle } from '@/hooks/useDocumentTitle';

export function AdvancedAnalysisPage() {
  useDocumentTitle('Advanced Battery Analysis');

  return (
    <>
      <PageHeader title="Advanced Battery Analysis" eyebrow="Experimental" />
      <PageContainer>
        <AdvancedAnalysisForm />
        <InputGuide note="The model’s result can differ from the formula, because it also learns from usage patterns. Experimental." />
      </PageContainer>
    </>
  );
}
