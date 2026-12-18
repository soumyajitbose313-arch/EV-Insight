import {
  createContext,
  Fragment,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from 'react';

import { getAccount, type Account } from '@/features/auth/accountApi';
import { SESSION_EVENT, notifySessionChanged } from '@/services/privateApi';

type AuthValue = {
  account: Account | null;
  loading: boolean;
  unavailable: boolean;
  setAccount: (account: Account | null) => void;
  notice: string | null;
  setNotice: (notice: string | null) => void;
};

const AuthContext = createContext<AuthValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [account, setUser] = useState<Account | null>(null);
  const [loading, setLoading] = useState(true);
  const [unavailable, setUnavailable] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const revision = useRef(0);
  const owner = useRef<string | null>(null);
  const [accountEpoch, setAccountEpoch] = useState(0);

  const setCurrentAccount = useCallback((user: Account | null) => {
    const next = user?.id ?? null;
    if (owner.current && owner.current !== next) setAccountEpoch((epoch) => epoch + 1);
    owner.current = next;
    setUser(user);
  }, []);

  useEffect(() => {
    let active = true;
    async function syncAccount() {
      const current = ++revision.current;
      try {
        const user = await getAccount();
        if (!active || current !== revision.current) return;
        setCurrentAccount(user);
        setUnavailable(false);
      } catch {
        if (active && current === revision.current) setUnavailable(true);
      } finally {
        if (active && current === revision.current) setLoading(false);
      }
    }
    function onFocus() {
      if (document.visibilityState === 'visible') void syncAccount();
    }
    void syncAccount();
    window.addEventListener(SESSION_EVENT, syncAccount);
    document.addEventListener('visibilitychange', onFocus);
    return () => {
      active = false;
      window.removeEventListener(SESSION_EVENT, syncAccount);
      document.removeEventListener('visibilitychange', onFocus);
    };
  }, [setCurrentAccount]);

  function setAccount(user: Account | null) {
    revision.current++;
    setCurrentAccount(user);
    setLoading(false);
    setUnavailable(false);
    setNotice(null);
    notifySessionChanged();
  }

  return (
    <AuthContext.Provider value={{ account, loading, unavailable, setAccount, notice, setNotice }}>
      <Fragment key={accountEpoch}>{children}</Fragment>
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthValue {
  const value = useContext(AuthContext);
  if (!value) throw new Error('useAuth must be used inside AuthProvider');
  return value;
}
