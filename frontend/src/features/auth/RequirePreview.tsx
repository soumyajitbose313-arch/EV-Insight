import { Navigate, Outlet, useLocation } from 'react-router';

import { useAuth } from '@/features/auth/AuthProvider';
import { isAudience } from '@/features/auth/previewSession';

/** Sends a signed-out visitor to sign in, remembering where they were going. */
export function RequirePreview() {
  const { preview } = useAuth();
  const { pathname, search, hash } = useLocation();
  if (preview) return <Outlet />;

  const params = new URLSearchParams({ next: `${pathname}${search}${hash}` });
  const audience = new URLSearchParams(search).get('for');
  if (isAudience(audience)) params.set('for', audience);

  return <Navigate replace to={`/sign-in?${params.toString()}`} />;
}
