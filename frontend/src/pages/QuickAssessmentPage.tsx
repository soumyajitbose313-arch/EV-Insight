import { InputGuide } from '@/components/forms/InputGuide';
import { PageContainer } from '@/components/layout/PageContainer';
import { PageHeader } from '@/components/layout/PageHeader';
import { ButtonLink } from '@/components/ui/Button';
import { QuickAssessmentForm } from '@/features/quick-assessment/forms/QuickAssessmentForm';
import { useDocumentTitle } from '@/hooks/useDocumentTitle';

export function QuickAssessmentPage() {
  useDocumentTitle('Quick Assessment');

  return (
    <>
      <PageHeader
        title="Quick Assessment"
        eyebrow="Capacity-based estimate"
        action={
          <ButtonLink to="/" className="min-h-11 px-5 py-2 text-sm">
            Back to Home
          </ButtonLink>
        }
      />
      <PageContainer>
        <QuickAssessmentForm />
        <InputGuide note="State of health = measured ÷ original × 100, so 34 ÷ 40 × 100 = 85%." />
      </PageContainer>
    </>
  );
}
