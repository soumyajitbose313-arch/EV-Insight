import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse } from 'msw';
import { expect, it } from 'vitest';

import { LOCAL_API, renderApp } from '@/test/renderApp';
import { server } from '@/test/server';

const reportId = '5341aebc-7350-4f2d-8bc9-8b3c33b5ddc4';
const created_at = '2026-12-17T12:00:00Z';
const calculation = { soh_percent: 85, range_estimates_km: { mixed: 170 } };

it('opens and deletes a saved report without leaving the dashboard', async () => {
  const user = userEvent.setup();
  const router = renderApp('/dashboard');
  let deleted = false;
  server.use(
    http.get(`${LOCAL_API}/reports`, () =>
      HttpResponse.json({
        data: {
          reports: deleted ? [] : [{ id: reportId, kind: 'quick', created_at, soh_percent: 85 }],
          next_offset: null,
        },
      }),
    ),
    http.get(`${LOCAL_API}/reports/${reportId}`, () =>
      HttpResponse.json({
        data: {
          report: { id: reportId, kind: 'quick', created_at, result: calculation },
        },
      }),
    ),
    http.delete(`${LOCAL_API}/reports/${reportId}`, ({ request }) => {
      expect(request.headers.get('X-EV-Request')).toBe('1');
      deleted = true;
      return HttpResponse.json({ data: { deleted: true } });
    }),
  );
  await user.click(await screen.findByRole('link', { name: 'Open results' }, { timeout: 4000 }));
  await user.click(
    await screen.findByRole('link', { name: /Quick Assessment.*85%/ }, { timeout: 4000 }),
  );
  expect(await screen.findByRole('heading', { name: 'Saved report' })).toBeInTheDocument();
  await user.click(await screen.findByRole('button', { name: 'Delete report' }));
  await user.click(screen.getByRole('button', { name: 'Confirm delete' }));
  await waitFor(() => expect(router.state.location.pathname).toBe('/dashboard/results'));
  expect(await screen.findByText('No saved reports of this type yet.')).toBeInTheDocument();
});

it('shows the result after a failed save and retries with the original key', async () => {
  const user = userEvent.setup();
  const keys: string[] = [];
  renderApp('/quick-assessment');
  server.use(
    http.post(`${LOCAL_API}/reports/quick`, ({ request }) => {
      keys.push(request.headers.get('Idempotency-Key') ?? '');
      const saved = keys.length > 1;
      return HttpResponse.json({
        data: {
          result: calculation,
          save_status: saved ? 'saved' : 'failed',
          report_id: saved ? reportId : null,
        },
        meta: { request_id: 'request-1', api_version: 'v1' },
      });
    }),
  );
  await user.type(await screen.findByRole('textbox', { name: 'Original battery capacity' }), '40');
  await user.type(screen.getByRole('textbox', { name: 'Current measured battery capacity' }), '34');
  await user.type(screen.getByRole('textbox', { name: 'Current state of charge (SOC)' }), '80');
  await user.type(screen.getByRole('textbox', { name: 'Energy consumption' }), '16');
  expect(screen.getByRole('checkbox', { name: 'Save to my report history' })).toBeChecked();
  await user.click(screen.getByRole('button', { name: 'Get result' }));
  expect(
    await screen.findByText('Report not saved. Your result is shown below.'),
  ).toBeInTheDocument();
  await user.click(screen.getByRole('button', { name: 'Retry saving' }));
  expect(await screen.findByRole('link', { name: 'your report history' })).toHaveAttribute(
    'href',
    `/dashboard/results/${reportId}`,
  );
  expect(keys).toHaveLength(2);
  expect(keys[0]).toMatch(/^[0-9a-f-]{36}$/);
  expect(keys[1]).toBe(keys[0]);
});
