import { MotionConfig } from 'motion/react';

import { AppProviders } from '@/app/AppProviders';
import { AppRouter } from '@/app/AppRouter';
import { ThemeProvider } from '@/app/ThemeProvider';

export function App() {
  return (
    <ThemeProvider>
      <AppProviders>
        {/* Reduced motion keeps fades and drops movement. */}
        <MotionConfig reducedMotion="user">
          <AppRouter />
        </MotionConfig>
      </AppProviders>
    </ThemeProvider>
  );
}
