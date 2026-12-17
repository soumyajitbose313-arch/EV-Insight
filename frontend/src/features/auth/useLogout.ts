import { useNavigate } from 'react-router';

import { useAuth } from '@/features/auth/AuthProvider';
import { useResults } from '@/features/results/ResultsStore';

/** Goes Home, then clears the in-memory results and ends the preview session. */
export function useLogout() {
  const navigate = useNavigate();
  const { adapter, endPreview, setNotice } = useAuth();
  const { clear } = useResults();

  return async () => {
    // Home must be on screen first. Ending the session while a protected page is
    // still showing would make its gate redirect to sign in instead.
    await navigate('/', { flushSync: true });
    clear();
    setNotice(null);
    endPreview();
    void adapter.signOut();
  };
}
