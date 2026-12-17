import { act, fireEvent, screen, waitFor, within } from '@testing-library/react';
import userEvent, { type UserEvent } from '@testing-library/user-event';
import { http, HttpResponse, type JsonBodyType } from 'msw';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { ESTIMATE_NOTICE } from '@/components/results/EstimateNotice';
import { FIELDS } from '@/features/quick-assessment/forms/QuickAssessmentForm';
import { toPayload, type QuickFormValues } from '@/features/quick-assessment/schemas';
import { buildPredictionRequest } from '@/services/advancedAnalysisContract';
import { httpClient } from '@/services/httpClient';
import { API, mockHealth, renderApp } from '@/test/renderApp';
import { server } from '@/test/server';

// Test values only. The running app contains no sample data.
const VALID: QuickFormValues = {
  original_capacity_kwh: '40',
  current_measured_capacity_kwh: '34',
  state_of_charge_percent: '80',
  driving: '16',
};

describe('advanced request builder', () => {
  it('builds the same nested body as Quick Assessment', () => {
    expect(buildPredictionRequest(VALID)).toStrictEqual({
      battery: {
        original_capacity_kwh: 40,
        current_measured_capacity_kwh: 34,
        state_of_charge_percent: 80,
      },
      consumption: { mixed_kwh_per_100km: 16 },
    });
    expect(buildPredictionRequest(VALID)).toStrictEqual(toPayload(VALID));
  });
});

const headers = { 'Access-Control-Allow-Origin': '*' };
const URL_PREDICT = `${API}/api/v1/ml/predict`;
const answer = (body: JsonBodyType, status = 200) =>
  server.use(http.post(URL_PREDICT, () => HttpResponse.json(body, { status, headers })));
const failure = (code: string, details: unknown[] = []) => ({
  success: false,
  error: { code, message: 'Traceback (most recent call last): secret', details },
  meta: { request_id: 'req-ml-1' },
});

type FieldName = keyof QuickFormValues;

const NAMES: FieldName[] = [
  'original_capacity_kwh',
  'current_measured_capacity_kwh',
  'state_of_charge_percent',
  'driving',
];
const LABELS: Record<FieldName, string> = {
  original_capacity_kwh: 'Original battery capacity',
  current_measured_capacity_kwh: 'Current measured battery capacity',
  state_of_charge_percent: 'Current state of charge (SOC)',
  driving: 'Energy consumption',
};

async function open() {
  const user = userEvent.setup();
  const router = renderApp('/advanced-analysis');
  await screen.findByRole('form', { name: 'Advanced Analysis' }, { timeout: 4000 });
  return { user, router };
}

const box = (field: FieldName) => screen.getByRole('textbox', { name: LABELS[field] });

/** Puts the valid test values into all four boxes. */
function fillValid() {
  for (const field of NAMES) fireEvent.change(box(field), { target: { value: VALID[field] } });
}

const send = (user: UserEvent) => user.click(screen.getByRole('button', { name: 'Run analysis' }));
const resultsHeading = () =>
  screen.findByRole('heading', { level: 1, name: 'Advanced Analysis Results' }, { timeout: 4000 });

beforeEach(() => mockHealth());

describe('Advanced Analysis page', () => {
  it('has the notice, the same four empty boxes as Quick Assessment, one button and the Guide link', async () => {
    await open();

    const form = within(screen.getByRole('form', { name: 'Advanced Analysis' }));
    expect(
      form.getByText('Experimental. Trained on synthetic data, not validated on real vehicles.'),
    ).toBeInTheDocument();
    const inputs = form.getAllByRole('textbox') as HTMLInputElement[];
    expect(inputs.map((input) => input.name)).toEqual(FIELDS.map((field) => field.name));
    expect(inputs.map((input) => input.labels?.[0]?.textContent)).toEqual(
      NAMES.map((name) => LABELS[name]),
    );
    for (const input of inputs) {
      expect(input).toHaveValue('');
      expect(input).toHaveAttribute('inputmode', 'decimal');
      expect(input).toHaveAttribute('autocomplete', 'off');
    }
    expect(box('original_capacity_kwh')).toHaveAccessibleDescription('kWh');
    expect(box('current_measured_capacity_kwh')).toHaveAccessibleDescription('kWh');
    expect(box('state_of_charge_percent')).toHaveAccessibleDescription('%');
    expect(box('driving')).toHaveAccessibleDescription('kWh/100 km');
    expect(form.getAllByRole('button').map((button) => button.textContent)).toEqual([
      'Run analysis',
    ]);
    expect(form.getByRole('link', { name: 'Guide' })).toHaveAttribute('href', '/dashboard/guide');
  });

  it('shows the input guide under the form, as plain text outside it', async () => {
    await open();

    const form = screen.getByRole('form', { name: 'Advanced Analysis' });
    const lines = [
      'Examples',
      'Original battery capacity: the battery’s full capacity when new, in kWh. Example: 40 kWh.',
      'Current measured battery capacity: how much energy the battery can now hold when fully charged, in kWh. Example: 34 kWh.',
      'Current state of charge (SOC): the charge percentage currently shown on the dashboard. Example: 80%.',
      'Energy consumption: your driving figure in kWh per 100 km. Example: 16 kWh/100 km.',
      'The model’s result can differ from the formula, because it also learns from usage patterns. Experimental.',
    ];
    for (const line of lines) {
      const element = screen.getByText(line);
      expect(form).not.toContainElement(element);
      expect(element.closest('a, button, label')).toBeNull();
    }
  });

  it('shows inline errors and a summary, focuses the first invalid field, and sends nothing', async () => {
    const post = vi.spyOn(httpClient, 'post');
    const { user } = await open();

    await send(user);

    const summary = await screen.findByRole('alert', { name: 'There are problems' });
    expect(within(summary).getAllByRole('link')).toHaveLength(4);
    expect(box('original_capacity_kwh')).toHaveFocus();
    expect(box('state_of_charge_percent')).toHaveAccessibleDescription(/from 0 to 100/);
    expect(post).not.toHaveBeenCalled();
  });

  it.each([
    ['original_capacity_kwh', '0'],
    ['current_measured_capacity_kwh', '-1'],
    ['state_of_charge_percent', '101'],
    ['state_of_charge_percent', 'NaN'],
    ['driving', 'Infinity'],
  ] as const)('does not send %s = %s', async (field, value) => {
    const post = vi.spyOn(httpClient, 'post');
    const { user } = await open();
    fillValid();
    fireEvent.change(box(field), { target: { value } });

    await send(user);

    const summary = await screen.findByRole('alert', { name: 'There is a problem' });
    expect(within(summary).getAllByRole('link')).toHaveLength(1);
    expect(box(field)).toHaveFocus();
    expect(post).not.toHaveBeenCalled();
  });

  it('posts the same nested JSON as Quick Assessment to /api/v1/ml/predict', async () => {
    let body: unknown;
    server.use(
      http.post(URL_PREDICT, async ({ request }) => {
        body = await request.json();
        return HttpResponse.json({ success: true, data: {} }, { headers });
      }),
    );
    const { user, router } = await open();
    fillValid();

    await send(user);

    await resultsHeading();
    expect(body).toStrictEqual(buildPredictionRequest(VALID));
    expect(router.state.location.search).toBe('');
    expect(router.state.location.state).toBeNull();
  });
});

describe('while waiting', () => {
  afterEach(() => vi.useRealTimers());

  it('shows the calm message, adds the wake-up line after 4 seconds, and blocks a second submit', async () => {
    let fail!: (reason: Error) => void;
    const post = vi
      .spyOn(httpClient, 'post')
      .mockReturnValue(new Promise((_resolve, reject) => (fail = reject)));
    await open();
    fillValid();

    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
    const form = screen.getByRole('form', { name: 'Advanced Analysis' });
    await act(async () => {
      fireEvent.submit(form);
    });

    expect(screen.getByText('Analysing, this can take a little while')).toBeInTheDocument();
    expect(screen.getByTestId('waiting-animation')).toBeInTheDocument();
    expect(screen.queryByRole('progressbar')).not.toBeInTheDocument();
    expect(form).not.toHaveTextContent(/\d\s*%/);
    expect(screen.getByRole('button', { name: 'Running' })).toBeDisabled();

    await act(async () => {
      fireEvent.submit(form);
    });
    expect(post).toHaveBeenCalledOnce();
    expect(post).toHaveBeenCalledWith(
      '/api/v1/ml/predict',
      buildPredictionRequest(VALID),
      expect.objectContaining({ timeout: 60_000 }),
    );

    await act(() => vi.advanceTimersByTimeAsync(3900));
    expect(screen.queryByText('The server may be waking up, please wait.')).not.toBeInTheDocument();
    await act(() => vi.advanceTimersByTimeAsync(200));
    expect(screen.getByText('The server may be waking up, please wait.')).toBeInTheDocument();

    await act(async () => fail(new Error('offline')));
    expect(screen.queryByText('Analysing, this can take a little while')).not.toBeInTheDocument();
    expect(screen.getByText(/Could not reach the service/)).toBeInTheDocument();
  });
});

describe('errors', () => {
  it('puts 422 details on the matching fields', async () => {
    answer(
      failure('INVALID_INPUT', [
        { field: 'consumption.mixed_kwh_per_100km', message: 'Value is too high.' },
      ]),
      422,
    );
    const { user } = await open();
    fillValid();

    await send(user);

    await waitFor(() => expect(box('driving')).toHaveFocus());
    expect(box('driving')).toHaveAccessibleDescription(
      /Value is too high\. Expected kWh\/100 km, greater than 0\./,
    );
    expect(screen.getByText('req-ml-1')).toBeInTheDocument();
  });

  it.each([
    [400, 'INVALID_INPUT', /could not accept these values/],
    [500, 'ML_INFERENCE_FAILED', /Something went wrong on the service/],
    [500, 'INTERNAL_ERROR', /Something went wrong on the service/],
  ])('shows a safe message for %i %s and keeps the values', async (status, code, text) => {
    answer(failure(code), status);
    const { user } = await open();
    fillValid();

    await send(user);

    expect(await screen.findByText(text)).toBeInTheDocument();
    expect(screen.getByText('req-ml-1')).toBeInTheDocument();
    expect(document.body).not.toHaveTextContent(/Traceback|secret/);
    for (const field of NAMES) expect(box(field)).toHaveValue(VALID[field]);
  });

  it('shows the unavailable state for 503, with a retry and a link to Quick Assessment', async () => {
    let calls = 0;
    server.use(
      http.post(URL_PREDICT, () => {
        calls += 1;
        return HttpResponse.json(failure('ML_MODEL_UNAVAILABLE'), { status: 503, headers });
      }),
    );
    const { user } = await open();
    fillValid();

    await send(user);

    expect(
      await screen.findByText('Advanced Analysis is unavailable right now'),
    ).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Go to Quick Assessment' })).toHaveAttribute(
      'href',
      '/quick-assessment',
    );
    await user.click(screen.getByRole('button', { name: 'Try again' }));
    await waitFor(() => expect(calls).toBe(2));
  });

  it('shows the connection message, keeps the values, and Try again resubmits them as they are now', async () => {
    const bodies: unknown[] = [];
    server.use(
      http.post(URL_PREDICT, async ({ request }) => {
        bodies.push(await request.json());
        return HttpResponse.error();
      }),
    );
    const { user } = await open();
    fillValid();

    await send(user);

    expect(
      await screen.findByText('Could not reach the service. Check your connection and try again.'),
    ).toBeInTheDocument();
    for (const field of NAMES) expect(box(field)).toHaveValue(VALID[field]);

    fireEvent.change(box('state_of_charge_percent'), { target: { value: '55' } });
    await user.click(screen.getByRole('button', { name: 'Try again' }));

    await waitFor(() => expect(bodies).toHaveLength(2));
    expect(bodies[1]).toMatchObject({ battery: { state_of_charge_percent: 55 } });
  });

  it('shows the same message for a timeout', async () => {
    vi.spyOn(httpClient, 'post').mockRejectedValue(
      Object.assign(new Error('timeout'), { code: 'ECONNABORTED' }),
    );
    const { user } = await open();
    fillValid();

    await send(user);

    expect(await screen.findByText(/Could not reach the service/)).toBeInTheDocument();
  });
});

describe('result from a mocked response', () => {
  it('shows one panel with the prediction, the model, the label and every warning', async () => {
    answer({
      success: true,
      data: {
        model_name: 'test-model',
        model_version: '0.0.test',
        prediction_scope: 'synthetic_pack_soh_experiment',
        predicted_soh_percent: 82.375,
        warnings: [
          { code: 'SYNTHETIC_MODEL_SCOPE', message: 'Not validated on real EV batteries.' },
          'A second test warning.',
        ],
      },
      meta: { request_id: 'req-ml-2' },
    });
    const { user } = await open();
    fillValid();

    await send(user);

    await resultsHeading();
    const panel = within(screen.getByTestId('prediction-panel'));
    expect(panel.getByText('82.375', { selector: '.sr-only' })).toBeInTheDocument();
    expect(panel.getByText('%')).toBeInTheDocument();
    expect(panel.getByText('Experimental')).toBeInTheDocument();
    expect(
      panel.getByText('Experimental synthetic-pack SOH inference, not a real-vehicle diagnosis'),
    ).toBeInTheDocument();
    expect(panel.getByText('test-model')).toBeInTheDocument();
    expect(panel.getByText('0.0.test')).toBeInTheDocument();
    expect(panel.getByText('synthetic_pack_soh_experiment')).toBeInTheDocument();
    expect(panel.getByText('SYNTHETIC_MODEL_SCOPE').closest('li')).toHaveTextContent(
      'SYNTHETIC_MODEL_SCOPE: Not validated on real EV batteries.',
    );
    expect(panel.getByText('A second test warning.')).toBeInTheDocument();
    expect(panel.getByText('req-ml-2')).toBeInTheDocument();
    expect(panel.getByTestId('estimate-notice')).toHaveTextContent(ESTIMATE_NOTICE);
    expect(screen.queryByRole('table')).not.toBeInTheDocument();
  });

  it('shows the health colour band beside the Experimental label when the flag is on', async () => {
    renderApp('/advanced-analysis/results', {
      results: { advanced: { data: { predicted_soh_percent: 82 } } },
      healthTone: true,
    });
    await resultsHeading();

    const panel = within(screen.getByTestId('prediction-panel'));
    expect(panel.getByText('Good remaining capacity')).toBeInTheDocument();
    expect(panel.getByText('Experimental')).toBeInTheDocument();
  });

  it.each([
    ['no prediction field', {}],
    ['null', { predicted_soh_percent: null }],
    ['text instead of a number', { predicted_soh_percent: 'high' }],
  ])('shows the empty state for %s, never zero', async (_name, data) => {
    answer({ success: true, data });
    const { user } = await open();
    fillValid();

    await send(user);

    expect(
      await screen.findByText('No prediction was returned.', {}, { timeout: 4000 }),
    ).toBeInTheDocument();
    expect(screen.queryByText(/^0%?$/)).not.toBeInTheDocument();
  });
});

describe('storage', () => {
  it.each(['success', 'failure'])(
    'touches no browser storage, cookie or console on a %s',
    async (outcome) => {
      answer(
        outcome === 'success' ? { success: true, data: {} } : failure('INTERNAL_ERROR'),
        outcome === 'success' ? 200 : 500,
      );
      const { user } = await open();
      const writes = vi.spyOn(Storage.prototype, 'setItem');
      const cookies = vi.spyOn(document, 'cookie', 'set');
      const logs = (['log', 'info', 'debug'] as const).map((level) => vi.spyOn(console, level));

      fillValid();
      await send(user);
      await screen.findByText(
        outcome === 'success' ? 'No prediction was returned.' : /Something went wrong/,
        {},
        { timeout: 4000 },
      );

      expect(writes).not.toHaveBeenCalled();
      expect(cookies).not.toHaveBeenCalled();
      logs.forEach((log) => expect(log).not.toHaveBeenCalled());
    },
  );
});
