import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { useState, type ReactNode } from 'react';

import { AuthProvider } from '@/features/auth/AuthProvider';
import { ResultsProvider } from '@/features/results/ResultsStore';

export function AppProviders({ children }: { children: ReactNode }) {
  const [queryClient] = useState(
    () =>
      new QueryClient({
        defaultOptions: {
          // Conservative on purpose: the PRD asks for no aggressive polling
          // and for retries of safe operations only.
          queries: { retry: 1, refetchOnWindowFocus: false },
          mutations: { retry: false },
        },
      }),
  );

  return (
    <QueryClientProvider client={queryClient}>
      <AuthProvider>
        <ResultsProvider>{children}</ResultsProvider>
      </AuthProvider>
    </QueryClientProvider>
  );
}
