import { PageContainer } from '@/components/layout/PageContainer';
import { PageHeader } from '@/components/layout/PageHeader';
import { ButtonLink } from '@/components/ui/Button';
import { useDocumentTitle } from '@/hooks/useDocumentTitle';

/** Recovery screen for render errors. It never shows the error itself. */
export function RouteErrorBoundary() {
  useDocumentTitle('Something went wrong');

  return (
    <>
      <div role="alert">
        <PageHeader title="Something went wrong" description="This page could not be displayed." />
      </div>
      <PageContainer>
        <ButtonLink to="/">Go to Home</ButtonLink>
      </PageContainer>
    </>
  );
}
