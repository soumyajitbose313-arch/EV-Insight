import { render } from '@testing-library/react';
import { MotionConfig } from 'motion/react';
import { http, HttpResponse } from 'msw';
import { useEffect, useState, type ComponentProps, type ReactNode } from 'react';
import { createMemoryRouter } from 'react-router';
import { RouterProvider } from 'react-router/dom';

import { AppProviders } from '@/app/AppProviders';
import { routes } from '@/app/routes';
import { HealthToneProvider } from '@/components/results/HealthBand';
import { isProtectedPath } from '@/features/auth/authNavigation';
import { ResultsProvider } from '@/features/results/ResultsStore';
import { ThemeProvider } from '@/app/ThemeProvider';
import { server } from '@/test/server';

export const API = 'https://api.test';
export const LOCAL_API = window.location.origin + '/api/v1';
export const ACCOUNT = {
  id: 'b8c21ce8-9a0c-4a3c-bf9c-55816e411db5',
  email: 'owner@example.test',
  display_name: 'EV Owner',
  city: null,
  variant: 'buyer',
};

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
  /** Start with a signed-in response. Defaults to true for the protected pages. */
  signedIn?: boolean;
};

/** The whole app at one address, without animation. */
export function renderApp(
  path: string,
  { results, healthTone = false, signedIn = isProtectedPath(path) }: RenderOptions = {},
) {
  const signedOut = () =>
    HttpResponse.json({ error: { code: 'SESSION_REQUIRED' } }, { status: 401 });
  server.use(
    http.get(LOCAL_API + '/auth/session', () =>
      signedIn ? HttpResponse.json({ data: { user: ACCOUNT } }) : signedOut(),
    ),
    http.post(LOCAL_API + '/auth/refresh', signedOut),
    http.post(LOCAL_API + '/auth/sign-out', () => {
      signedIn = false;
      return HttpResponse.json({ data: { signed_out: true } });
    }),
    http.post(LOCAL_API + '/auth/sign-in', () => {
      signedIn = true;
      return HttpResponse.json({ data: { user: ACCOUNT } });
    }),
    http.get(LOCAL_API + '/reports', () =>
      HttpResponse.json({ data: { reports: [], next_offset: null } }),
    ),
  );
  const router = createMemoryRouter(routes, { initialEntries: [path] });
  function TestResults({ children }: { children: ReactNode }) {
    const [seed] = useState(results);
    useEffect(() => {
      results = undefined;
    }, []);
    return <ResultsProvider {...(seed ? { initial: seed } : {})}>{children}</ResultsProvider>;
  }
  render(
    <ThemeProvider>
      <AppProviders>
        <TestResults>
          <HealthToneProvider enabled={healthTone}>
            <MotionConfig skipAnimations>
              <RouterProvider router={router} />
            </MotionConfig>
          </HealthToneProvider>
        </TestResults>
      </AppProviders>
    </ThemeProvider>,
  );
  return router;
}
