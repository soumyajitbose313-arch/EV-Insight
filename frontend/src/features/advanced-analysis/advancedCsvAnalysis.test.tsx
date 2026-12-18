import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse } from 'msw';
import { expect, it } from 'vitest';

import { CSV_HEADER } from '@/features/advanced-analysis/csv';
import { API, renderApp } from '@/test/renderApp';
import { server } from '@/test/server';

const endpoint = `${API}/api/v1/ml/predict-csv`;
const headers = { 'Access-Control-Allow-Origin': '*' };
const data = '500,60,25,0.2,70,12,360,-10';
const info = {
  model_name: 'SOH report',
  model_version: '1.0.0',
  prediction_scope: 'synthetic_pack_soh_experiment',
  limitation: 'Experimental results for synthetic data.',
};

it('previews the input then opens the dashboard with each returned prediction', async () => {
  const user = userEvent.setup();
  let multipart: string | undefined;
  server.use(
    http.post(endpoint, async ({ request }) => {
      expect(request.headers.get('content-type')).toMatch(/^multipart\/form-data; boundary=/);
      multipart = await request.text();
      return HttpResponse.json(
        {
          success: true,
          data: {
            ...info,
            row_count: 2,
            predictions: [
              { row_number: 1, predicted_soh_percent: 84.125, warnings: [] },
              {
                row_number: 2,
                predicted_soh_percent: 105,
                warnings: [{ message: 'Outside the SOH interval.' }],
              },
            ],
          },
        },
        { headers },
      );
    }),
    http.get(`${API}/api/v1/ml/model-info`, () =>
      HttpResponse.json(
        {
          success: true,
          data: {
            ...info,
            held_out_batteries: 390,
            held_out_rows: 4880,
            held_out_metrics: { mae_pp: 1.97 },
            scenario_bounds: null,
          },
        },
        { headers },
      ),
    ),
    http.post(`${API}/api/v1/ml/cycle-decay`, () =>
      HttpResponse.json(
        {
          success: true,
          data: {
            model_name: info.model_name,
            model_version: info.model_version,
            points: [
              { cycle_count: 0, predicted_soh_percent: 94.5, warnings: [] },
              { cycle_count: 333, predicted_soh_percent: 93.87, warnings: [] },
              { cycle_count: 500, predicted_soh_percent: 92.4, warnings: [] },
            ],
          },
        },
        { headers },
      ),
    ),
  );
  const router = renderApp('/advanced-analysis');
  const form = await screen.findByRole('form', { name: 'CSV batch prediction' }, { timeout: 4000 });
  const csv =
    CSV_HEADER + ',battery_label\n' + data + ',Pack A\n' + data.replace('500', '550') + ',Pack B\n';
  await user.upload(
    within(form).getByLabelText('CSV file'),
    new File([csv], 'battery.csv', { type: 'text/csv' }),
  );
  expect(await screen.findByRole('region', { name: 'CSV preview' })).toHaveTextContent('Pack A');
  await user.click(within(form).getByRole('button', { name: 'Run analysis' }));
  await screen.findByText('Prediction workspace', {}, { timeout: 4000 });
  await user.click(await screen.findByRole('button', { name: 'Data table' }));
  const table = await screen.findByRole(
    'table',
    { name: 'CSV SOH predictions' },
    { timeout: 4000 },
  );
  expect(multipart).toContain('name="file"; filename="battery.csv"');
  expect(multipart).not.toContain('battery_label');
  expect(router.state.location.search).toBe('?tab=advanced');
  const choice = within(table).getByRole('button', { name: 'Select CSV line 3' });
  expect(choice.closest('tr')).toHaveTextContent('105%');
  await user.click(choice);
  expect(screen.getByRole('region', { name: '3D battery view' })).toHaveTextContent('105%');
  await user.click(screen.getByRole('button', { name: 'Evidence' }));
  expect(screen.getByText(/synthetic-pack model features/)).toBeVisible();
  await user.click(screen.getByRole('button', { name: 'Data table' }));
  await user.selectOptions(screen.getByLabelText('Battery filter'), ':Pack A');
  expect(
    within(table).queryByRole('button', { name: 'Select CSV line 3' }),
  ).not.toBeInTheDocument();
}, 10000);

it('shows one value instead of a repeated range for a single-row upload', async () => {
  const user = userEvent.setup();
  server.use(
    http.post(endpoint, () =>
      HttpResponse.json(
        {
          success: true,
          data: {
            ...info,
            row_count: 1,
            predictions: [
              { row_number: 1, predicted_soh_percent: 93.87, warnings: [] },
            ],
          },
        },
        { headers },
      ),
    ),
    http.get(`${API}/api/v1/ml/model-info`, () =>
      HttpResponse.json(
        {
          success: true,
          data: {
            ...info,
            held_out_batteries: 390,
            held_out_rows: 4880,
            held_out_metrics: { mae_pp: 1.97 },
            scenario_bounds: null,
          },
        },
        { headers },
      ),
    ),
    http.post(`${API}/api/v1/ml/cycle-decay`, () =>
      HttpResponse.json(
        {
          success: true,
          data: {
            model_name: info.model_name,
            model_version: info.model_version,
            points: [
              { cycle_count: 0, predicted_soh_percent: 94.5, warnings: [] },
              { cycle_count: 333, predicted_soh_percent: 93.87, warnings: [] },
              { cycle_count: 500, predicted_soh_percent: 92.4, warnings: [] },
            ],
          },
        },
        { headers },
      ),
    ),
  );

  renderApp('/advanced-analysis');
  const form = await screen.findByRole('form', { name: 'CSV batch prediction' });
  const csv = CSV_HEADER + ',battery_label\n' + data + ',Nissan Leaf 2018\n';
  await user.upload(
    within(form).getByLabelText('CSV file'),
    new File([csv], 'used_ev_single_nissan_leaf.csv', { type: 'text/csv' }),
  );
  await user.click(within(form).getByRole('button', { name: 'Run analysis' }));

  await screen.findByText('Prediction workspace', {}, { timeout: 4000 });
  const rangeLabel = (await screen.findAllByText('Range')).find((element) => element.tagName === 'P');
  if (!rangeLabel) throw new Error('Range metric was not rendered.');
  const rangeCard = rangeLabel.parentElement;
  expect(rangeCard).not.toBeNull();
  expect(within(rangeCard!).getByText('93.87%')).toBeVisible();
  expect(screen.queryByText('93.87–93.87%')).not.toBeInTheDocument();
  expect(screen.getByRole('region', { name: '3D battery view' })).toHaveTextContent('93.87%');
  expect(screen.getByRole('button', { name: 'Download PDF' })).toBeVisible();
  await user.click(screen.getByRole('button', { name: 'Battery decay' }));
  expect(await screen.findByRole('img', { name: 'Battery decay prediction by cycle count' })).toBeVisible();
  expect(screen.getByText(/Hover or focus a point/)).toBeVisible();
}, 10000);

it('maps a backend value error to the uploaded physical line', async () => {
  const user = userEvent.setup();
  server.use(
    http.post(endpoint, () =>
      HttpResponse.json(
        {
          success: false,
          error: {
            code: 'INVALID_CSV_VALUE',
            message: 'Invalid CSV value.',
            details: [
              { field: 'file.rows.2.voltage_avg_v', issue: 'Input should be greater than 0' },
            ],
          },
        },
        { headers, status: 422 },
      ),
    ),
  );
  renderApp('/advanced-analysis');
  const form = await screen.findByRole('form', { name: 'CSV batch prediction' });
  const file = new File(
    [CSV_HEADER + '\n' + data + '\n\n' + data.replace('360', '-360') + '\n'],
    'pack.csv',
  );
  await user.upload(within(form).getByLabelText('CSV file'), file);
  await screen.findByRole('region', { name: 'CSV preview' });
  await user.click(within(form).getByRole('button', { name: 'Run analysis' }));
  expect(await within(form).findByRole('alert')).toHaveTextContent(
    'CSV line 4, Average pack voltage',
  );
});

it.each(['/quick-assessment', '/advanced-analysis'])(
  'goes Home without ending the account from %s',
  async (path) => {
    const user = userEvent.setup();
    const router = renderApp(path);
    await user.click(await screen.findByRole('link', { name: 'Back to Home' }, { timeout: 4000 }));
    expect(router.state.location.pathname).toBe('/');
    expect(await screen.findByText('EV Owner')).toBeInTheDocument();
  },
);
