import { createContext, useContext, useMemo, useState, type ReactNode } from 'react';

import { createAuthAdapter, type AuthAdapter, type AuthVariant } from '@/features/auth/authAdapter';
import { PERSIST_PREVIEW_SESSION } from '@/features/auth/config';
import { readPreviewSession, writePreviewSession } from '@/features/auth/previewSession';

type AuthValue = {
  adapter: AuthAdapter;
  /** A one-off message for the next page, held in memory only. */
  notice: string | null;
  setNotice: (notice: string | null) => void;
  /** The audience of the preview session, or null when signed out. */
  preview: AuthVariant | null;
  startPreview: (audience: AuthVariant) => void;
  endPreview: () => void;
};

const AuthContext = createContext<AuthValue | null>(null);

export function AuthProvider({
  children,
  adapter: given,
  persist = PERSIST_PREVIEW_SESSION,
}: {
  children: ReactNode;
  /** For tests. The app uses createAuthAdapter(). */
  adapter?: AuthAdapter;
  /** For tests. The app uses PERSIST_PREVIEW_SESSION. */
  persist?: boolean;
}) {
  const [adapter] = useState(() => given ?? createAuthAdapter());
  const [notice, setNotice] = useState<string | null>(null);
  const [preview, setPreview] = useState(() => (persist ? readPreviewSession() : null));
  const value = useMemo(() => {
    const change = (audience: AuthVariant | null) => {
      setPreview(audience);
      if (persist) writePreviewSession(audience);
    };
    return {
      adapter,
      notice,
      setNotice,
      preview,
      startPreview: change,
      endPreview: () => change(null),
    };
  }, [adapter, notice, preview, persist]);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthValue {
  const value = useContext(AuthContext);
  if (!value) throw new Error('useAuth must be used inside AuthProvider');
  return value;
}
