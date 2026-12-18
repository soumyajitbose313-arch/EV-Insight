import { Navigate, Outlet, useLocation } from 'react-router';

import { useAuth } from '@/features/auth/AuthProvider';
import { isAudience } from '@/features/auth/authNavigation';

export function RequireAccount() {
  const { account, loading, unavailable } = useAuth();
  const { pathname, search, hash } = useLocation();
  if (loading)
    return (
      <p role="status" className="shell py-12">
        Checking your session…
      </p>
    );
  if (account) return <Outlet />;
  if (unavailable) {
    return (
      <p role="alert" className="shell py-12">
        Accounts are temporarily unavailable. Reload the page to try again.
      </p>
    );
  }

  const params = new URLSearchParams({ next: `${pathname}${search}${hash}` });
  const audience = new URLSearchParams(search).get('for');
  if (isAudience(audience)) params.set('for', audience);

  return <Navigate replace to={`/sign-in?${params.toString()}`} />;
}
