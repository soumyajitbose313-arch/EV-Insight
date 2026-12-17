import { PageContainer } from '@/components/layout/PageContainer';
import { PageHeader } from '@/components/layout/PageHeader';
import { ButtonLink } from '@/components/ui/Button';
import { useDocumentTitle } from '@/hooks/useDocumentTitle';

export function NotFoundPage() {
  useDocumentTitle('Page not found');

  return (
    <>
      <PageHeader title="Page not found" description="There is no page at this address." />
      <PageContainer>
        <ButtonLink to="/">Go to Home</ButtonLink>
      </PageContainer>
    </>
  );
}
