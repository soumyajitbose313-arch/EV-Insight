import { render } from '@testing-library/react';
import { MotionConfig } from 'motion/react';
import { http, HttpResponse } from 'msw';
import type { ComponentProps } from 'react';
import { createMemoryRouter } from 'react-router';
import { RouterProvider } from 'react-router/dom';

import { AppProviders } from '@/app/AppProviders';
import { routes } from '@/app/routes';
import { HealthToneProvider } from '@/components/results/HealthBand';
import { isProtectedPath, writePreviewSession } from '@/features/auth/previewSession';
import { ResultsProvider } from '@/features/results/ResultsStore';
import { ThemeProvider } from '@/app/ThemeProvider';
import { server } from '@/test/server';

export const API = 'https://api.test';

/** Answers both readiness checks. Register other handlers after rendering to override. */
export function mockHealth(ml: 'available' | 'unavailable' = 'available') {
  // The API is on another origin, so like the real one it must allow this page.
  const headers = { 'Access-Control-Allow-Origin': '*' };
  const data = { quick_assessment: 'available', ml_analysis: ml };
  server.use(
    http.get(`${API}/health`, () =>
      HttpResponse.json({ success: true, data: { status: 'ok' } }, { headers }),
    ),
    http.get(`${API}/health/ready`, () => HttpResponse.json({ success: true, data }, { headers })),
  );
}

type RenderOptions = {
  /** In-memory results, as the forms would leave them. */
  results?: ComponentProps<typeof ResultsProvider>['initial'];
  /** VITE_ENABLE_HEALTH_TONE for this render. Off by default, as in the code. */
  healthTone?: boolean;
  /** Start with a preview session. Defaults to true for the protected pages. */
  signedIn?: boolean;
};

/** The whole app at one address, without animation. */
export function renderApp(
  path: string,
  { results, healthTone = false, signedIn = isProtectedPath(path) }: RenderOptions = {},
) {
  writePreviewSession(signedIn ? 'buyer' : null);
  const router = createMemoryRouter(routes, { initialEntries: [path] });
  render(
    <ThemeProvider>
      <AppProviders>
        <ResultsProvider {...(results ? { initial: results } : {})}>
          <HealthToneProvider enabled={healthTone}>
            <MotionConfig skipAnimations>
              <RouterProvider router={router} />
            </MotionConfig>
          </HealthToneProvider>
        </ResultsProvider>
      </AppProviders>
    </ThemeProvider>,
  );
  return router;
}
