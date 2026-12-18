import { useNavigate } from 'react-router';

import { useAuth } from '@/features/auth/AuthProvider';
import { accountApi } from '@/features/auth/accountApi';
import { friendlyApiError } from '@/services/apiError';

export function useLogout() {
  const navigate = useNavigate();
  const { setAccount, setNotice } = useAuth();

  return async () => {
    try {
      const message = await accountApi.signOut();
      await navigate('/', { flushSync: true });
      setAccount(null);
      if (message) setNotice(message);
    } catch (error) {
      setNotice(friendlyApiError(error));
    }
  };
}
