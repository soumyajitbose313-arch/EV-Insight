import type { ReactNode } from 'react';

export function PageContainer({ children }: { children: ReactNode }) {
  return <div className="shell space-y-6 py-12">{children}</div>;
}
