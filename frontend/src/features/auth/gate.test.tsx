import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse } from 'msw';
import { expect, it } from 'vitest';

import { safeNext } from '@/features/auth/authNavigation';
import { ACCOUNT, LOCAL_API, renderApp } from '@/test/renderApp';
import { server } from '@/test/server';

it.each([
  '/dashboard',
  '/dashboard/results',
  '/dashboard/results?tab=advanced',
  '/dashboard/guide',
  '/dashboard/profile',
  '/dashboard/no-such-page',
  '/quick-assessment',
  '/quick-assessment/results',
  '/advanced-analysis',
  '/advanced-analysis/results',
])('sends a signed-out visitor from %s to sign-in', async (path) => {
  const router = renderApp(path, { signedIn: false });
  await waitFor(() => expect(router.state.location.pathname).toBe('/sign-in'));
  expect(new URLSearchParams(router.state.location.search).get('next')).toBe(path);
});

it.each(['https://elsewhere.example/dashboard', '//elsewhere.example/dashboard', '/sign-in'])(
  'rejects an unsafe return path %s',
  (path) => expect(safeNext(path)).toBeNull(),
);

it('keeps Guide on the same device session and can sign out from the dashboard', async () => {
  const user = userEvent.setup();
  const router = renderApp('/dashboard/guide');
  let signedOut = false;
  server.use(
    http.post(`${LOCAL_API}/auth/sign-out`, () => {
      signedOut = true;
      return HttpResponse.json({ data: { signed_out: true } });
    }),
  );
  await screen.findByRole('heading', { name: 'Guide' });
  await user.click(
    within(screen.getByRole('navigation', { name: 'Dashboard' })).getByRole('button', {
      name: 'Logout',
    }),
  );
  await waitFor(() => expect(router.state.location.pathname).toBe('/'));
  expect(signedOut).toBe(true);
});

it('refreshes an expired session and then restores a protected route', async () => {
  let renewed = false;
  let refreshes = 0;
  const router = renderApp('/dashboard/profile', { signedIn: false });
  server.use(
    http.get(`${LOCAL_API}/auth/session`, () =>
      renewed
        ? HttpResponse.json({ data: { user: ACCOUNT } })
        : HttpResponse.json({ error: { code: 'SESSION_REQUIRED' } }, { status: 401 }),
    ),
    http.post(`${LOCAL_API}/auth/refresh`, () => {
      refreshes++;
      renewed = true;
      return HttpResponse.json({ data: { user: ACCOUNT } });
    }),
  );
  expect(await screen.findByText(ACCOUNT.email)).toBeInTheDocument();
  expect(refreshes).toBe(1);
  expect(router.state.location.pathname).toBe('/dashboard/profile');
});
