import { screen, waitFor, within } from '@testing-library/react';
import userEvent, { type UserEvent } from '@testing-library/user-event';
import { http, HttpResponse, type JsonBodyType } from 'msw';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { ESTIMATE_NOTICE } from '@/components/results/EstimateNotice';
import {
  EMPTY_VALUES,
  quickFormSchema,
  toPayload,
  type FieldName,
  type QuickFormValues,
} from '@/features/quick-assessment/schemas';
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

const errorFields = (values: Partial<QuickFormValues>) => {
  const result = quickFormSchema.safeParse({ ...VALID, ...values });
  return result.success ? [] : result.error.issues.map((issue) => issue.path.join('.'));
};

describe('quick form schema', () => {
  it('accepts a valid set of values', () => {
    expect(errorFields({})).toEqual([]);
  });

  const positive: FieldName[] = [
    'original_capacity_kwh',
    'current_measured_capacity_kwh',
    'driving',
  ];
  const bad = [
    '',
    '   ',
    '0',
    '-1',
    'NaN',
    'Infinity',
    '-Infinity',
    'abc',
    '1e999',
    '9'.repeat(400),
  ];
  it.each(positive.flatMap((field) => bad.map((value) => [field, value] as const)))(
    'rejects %s = "%s"',
    (field, value) => {
      expect(errorFields({ [field]: value })).toEqual([field]);
    },
  );

  it.each(positive)('accepts a small positive %s', (field) => {
    expect(errorFields({ [field]: '0.01' })).toEqual([]);
  });

  it.each(['0', '100', '0.0', '55.5'])('accepts state of charge %s', (value) => {
    expect(errorFields({ state_of_charge_percent: value })).toEqual([]);
  });

  it.each(['101', '100.01', '-1', '', '   ', 'NaN', 'Infinity', '-Infinity'])(
    'rejects state of charge "%s"',
    (value) => {
      expect(errorFields({ state_of_charge_percent: value })).toEqual(['state_of_charge_percent']);
    },
  );

  it('allows a measured capacity above the original', () => {
    expect(errorFields({ current_measured_capacity_kwh: '42' })).toEqual([]);
  });

  it('requires all four, and says the unit and range for each', () => {
    const result = quickFormSchema.safeParse(EMPTY_VALUES);
    const messages = result.error!.issues.map((issue) => issue.message);
    expect(messages).toEqual([
      'Enter the original capacity in kWh, as a number greater than 0.',
      'Enter the current measured capacity in kWh, as a number greater than 0.',
      'Enter the state of charge in %, as a number from 0 to 100.',
      'Enter the driving consumption in kWh/100 km, as a number greater than 0.',
    ]);
  });
});

describe('quick payload mapping', () => {
  it('nests the values, with Driving as mixed_kwh_per_100km and nothing else', () => {
    expect(toPayload(VALID)).toStrictEqual({
      battery: {
        original_capacity_kwh: 40,
        current_measured_capacity_kwh: 34,
        state_of_charge_percent: 80,
      },
      consumption: { mixed_kwh_per_100km: 16 },
    });
  });

  it('keeps a state of charge of 0 and decimals as typed', () => {
    const payload = toPayload({ ...VALID, state_of_charge_percent: '0', driving: ' 15.75 ' });
    expect(payload.battery.state_of_charge_percent).toBe(0);
    expect(payload.consumption.mixed_kwh_per_100km).toBe(15.75);
  });
});

const headers = { 'Access-Control-Allow-Origin': '*' };
const URL_QUICK = `${API}/api/v1/assessments/quick`;
const answer = (body: JsonBodyType, status = 200) =>
  server.use(http.post(URL_QUICK, () => HttpResponse.json(body, { status, headers })));
const failure = (code: string, details: unknown[] = []) => ({
  success: false,
  error: { code, message: 'Traceback (most recent call last): secret', details },
  meta: { request_id: 'req-test-1' },
});

async function open() {
  const user = userEvent.setup();
  const router = renderApp('/quick-assessment');
  await screen.findByRole('form', { name: 'Quick Assessment' }, { timeout: 4000 });
  await user.click(screen.getByRole('checkbox', { name: 'Save to my report history' }));
  return { user, router };
}

const box = (name: string) => screen.getByRole('textbox', { name });

async function fillValid(user: UserEvent) {
  await user.type(box('Original battery capacity'), '40');
  await user.type(box('Current measured battery capacity'), '34');
  await user.type(box('Current state of charge (SOC)'), '80');
  await user.type(box('Energy consumption'), '16');
}

const send = (user: UserEvent) => user.click(screen.getByRole('button', { name: 'Get result' }));
const resultsHeading = () =>
  screen.findByRole('heading', { level: 1, name: 'Quick Assessment Results' }, { timeout: 4000 });

describe('Quick Assessment page', () => {
  beforeEach(() => mockHealth());

  it('has exactly four empty number boxes in order, with units, one button and the Guide link', async () => {
    await open();

    const form = within(screen.getByRole('form', { name: 'Quick Assessment' }));
    const inputs = form.getAllByRole('textbox');
    expect(inputs.map((input) => (input as HTMLInputElement).name)).toEqual([
      'original_capacity_kwh',
      'current_measured_capacity_kwh',
      'state_of_charge_percent',
      'driving',
    ]);
    for (const input of inputs) {
      expect(input).toHaveValue('');
      expect(input).toHaveAttribute('inputmode', 'decimal');
      expect(input).toHaveAttribute('autocomplete', 'off');
    }
    expect(box('Original battery capacity')).toHaveAccessibleDescription('kWh');
    expect(box('Current measured battery capacity')).toHaveAccessibleDescription('kWh');
    expect(box('Current state of charge (SOC)')).toHaveAccessibleDescription('%');
    expect(box('Energy consumption')).toHaveAccessibleDescription('kWh/100 km');
    expect(form.queryByRole('combobox')).not.toBeInTheDocument();
    expect(form.getAllByRole('button').map((button) => button.textContent)).toEqual(['Get result']);
    expect(form.getByRole('link', { name: 'How to read these numbers' })).toHaveAttribute(
      'href',
      '/dashboard/guide',
    );
  });

  it('shows the four labels from the input table, with empty boxes', async () => {
    await open();

    const inputs = screen.getAllByRole('textbox');
    expect(inputs.map((input) => (input as HTMLInputElement).labels?.[0]?.textContent)).toEqual([
      'Original battery capacity',
      'Current measured battery capacity',
      'Current state of charge (SOC)',
      'Energy consumption',
    ]);
    for (const input of inputs) expect(input).toHaveValue('');
  });

  it('shows the input guide under the form, as plain text outside it', async () => {
    await open();

    const form = screen.getByRole('form', { name: 'Quick Assessment' });
    const lines = [
      'Examples',
      'Original battery capacity: the battery’s full capacity when new, in kWh. Example: 40 kWh.',
      'Current measured battery capacity: how much energy the battery can now hold when fully charged, in kWh. Example: 34 kWh.',
      'Current state of charge (SOC): the charge percentage currently shown on the dashboard. Example: 80%.',
      'Energy consumption: your driving figure in kWh per 100 km. Example: 16 kWh/100 km.',
      'State of health = measured ÷ original × 100, so 34 ÷ 40 × 100 = 85%.',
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
    expect(box('Original battery capacity')).toHaveFocus();
    expect(box('Original battery capacity')).toHaveAttribute('aria-invalid', 'true');
    expect(box('Current state of charge (SOC)')).toHaveAccessibleDescription(/from 0 to 100/);
    expect(post).not.toHaveBeenCalled();
  });

  it('sends the nested JSON and shows the mocked response on the results page', async () => {
    let body: unknown;
    server.use(
      http.post(URL_QUICK, async ({ request }) => {
        body = await request.json();
        return HttpResponse.json(
          {
            success: true,
            data: {
              soh_percent: 85,
              original_capacity_kwh: 40,
              current_measured_capacity_kwh: 34,
            },
            meta: { request_id: 'req-test-2' },
          },
          { headers },
        );
      }),
    );
    const { user, router } = await open();
    await fillValid(user);

    await send(user);

    await resultsHeading();
    expect(body).toStrictEqual(toPayload(VALID));
    expect(router.state.location.pathname).toBe('/quick-assessment/results');
    expect(router.state.location.search).toBe('');
    expect(router.state.location.state).toBeNull();
    expect(screen.getByTestId('formula')).toHaveTextContent(
      '34 kWh measured / 40 kWh original = 85%',
    );
    expect(screen.getByTestId('estimate-notice')).toHaveTextContent(ESTIMATE_NOTICE);
    expect(screen.getByText('req-test-2')).toBeInTheDocument();
  });

  it.each([
    ['fields missing', {}],
    ['fields of the wrong type', { soh_percent: 'x', warnings: 4, limitations: {} }],
    ['null fields', { soh_percent: null, range_estimates_km: null, warnings: null }],
  ])('renders a success with %s without inventing figures', async (_name, data) => {
    answer({ success: true, data });
    const { user } = await open();
    await fillValid(user);

    await send(user);

    expect(
      await screen.findByText(
        'The response did not include a state of health figure.',
        {},
        { timeout: 4000 },
      ),
    ).toBeInTheDocument();
    expect(screen.queryByTestId('formula')).not.toBeInTheDocument();
  });

  it('treats a 200 without the envelope as an unreadable answer', async () => {
    answer({ hello: 'there' });
    const { user, router } = await open();
    await fillValid(user);

    await send(user);

    expect(await screen.findByText(/could not read/)).toBeInTheDocument();
    expect(router.state.location.pathname).toBe('/quick-assessment');
  });

  it('puts 422 details on the matching fields, Driving included', async () => {
    answer(
      failure('INVALID_INPUT', [
        { field: 'battery.current_measured_capacity_kwh', message: 'Value is too large.' },
        { field: 'consumption.mixed_kwh_per_100km', issue: 'must_be_positive' },
      ]),
      422,
    );
    const { user } = await open();
    await fillValid(user);

    await send(user);

    const summary = await screen.findByRole('alert', { name: 'There are problems' });
    expect(within(summary).getAllByRole('link')).toHaveLength(2);
    expect(box('Current measured battery capacity')).toHaveAccessibleDescription(
      /Value is too large\. Expected kWh, greater than 0\./,
    );
    expect(box('Energy consumption')).toHaveAttribute('aria-invalid', 'true');
    expect(box('Current measured battery capacity')).toHaveFocus();
    expect(screen.getByText(/Correct the marked fields/)).toBeInTheDocument();
    expect(screen.getByText('req-test-1')).toBeInTheDocument();
  });

  it.each([
    [400, 'INVALID_INPUT', /could not accept these values/],
    [500, 'INTERNAL_ERROR', /Something went wrong on the service/],
  ])(
    'shows a safe message and the request ID for %i, keeping the values',
    async (status, code, text) => {
      answer(failure(code), status);
      const { user } = await open();
      await fillValid(user);

      await send(user);

      expect(await screen.findByText(text)).toBeInTheDocument();
      expect(screen.getByText('req-test-1')).toBeInTheDocument();
      expect(document.body).not.toHaveTextContent(/Traceback|secret/);
      expect(box('Original battery capacity')).toHaveValue('40');
      expect(box('Energy consumption')).toHaveValue('16');
    },
  );

  it('shows the connection message, keeps the values, and Try again resubmits them as they are now', async () => {
    const bodies: unknown[] = [];
    server.use(
      http.post(URL_QUICK, async ({ request }) => {
        bodies.push(await request.json());
        return HttpResponse.error();
      }),
    );
    const { user } = await open();
    await fillValid(user);

    await send(user);

    expect(
      await screen.findByText('Could not reach the service. Check your connection and try again.'),
    ).toBeInTheDocument();
    expect(box('Original battery capacity')).toHaveValue('40');
    expect(box('Current measured battery capacity')).toHaveValue('34');
    expect(box('Current state of charge (SOC)')).toHaveValue('80');
    expect(box('Energy consumption')).toHaveValue('16');

    await user.clear(box('Current state of charge (SOC)'));
    await user.type(box('Current state of charge (SOC)'), '55');
    await user.click(screen.getByRole('button', { name: 'Try again' }));

    await waitFor(() => expect(bodies).toHaveLength(2));
    expect(bodies[1]).toMatchObject({ battery: { state_of_charge_percent: 55 } });
  });

  it('treats a timeout as a connection failure, with the 30 s limit', async () => {
    const post = vi
      .spyOn(httpClient, 'post')
      .mockRejectedValue(Object.assign(new Error('timeout'), { code: 'ECONNABORTED' }));
    const { user } = await open();
    await fillValid(user);

    await send(user);

    expect(await screen.findByText(/Could not reach the service/)).toBeInTheDocument();
    expect(post).toHaveBeenCalledWith(
      '/api/v1/assessments/quick',
      toPayload(VALID),
      expect.objectContaining({ timeout: 30_000 }),
    );
  });

  it('blocks a second submit while the first is running', async () => {
    let fail!: (reason: Error) => void;
    const post = vi
      .spyOn(httpClient, 'post')
      .mockReturnValue(new Promise((_resolve, reject) => (fail = reject)));
    const { user } = await open();
    await fillValid(user);

    await send(user);
    const busy = await screen.findByRole('button', { name: 'Sending' });
    expect(busy).toBeDisabled();
    expect(busy).toHaveAttribute('aria-busy', 'true');
    await user.type(box('Energy consumption'), '{Enter}');
    await user.click(busy);
    expect(post).toHaveBeenCalledOnce();

    fail(new Error('offline'));
    await screen.findByText(/Could not reach the service/);
  });

  it('keeps what was typed across a visit to the Guide', async () => {
    const { user, router } = await open();
    await user.type(box('Original battery capacity'), '40');

    await user.click(screen.getByRole('link', { name: 'How to read these numbers' }));
    await screen.findByRole('heading', { level: 1, name: /Guide/ }, { timeout: 4000 });
    await router.navigate('/quick-assessment');

    expect(
      await screen.findByRole('textbox', { name: 'Original battery capacity' }, { timeout: 4000 }),
    ).toHaveValue('40');
  });

  it('forgets what was typed after a logout', async () => {
    const { user, router } = await open();
    await user.type(box('Original battery capacity'), '40');

    await user.click(screen.getAllByRole('button', { name: 'Logout' })[0]!);
    await waitFor(() => expect(router.state.location.pathname).toBe('/'));
    await router.navigate('/quick-assessment');
    await user.type(await screen.findByLabelText('Email address'), 'test@example.com');
    await user.type(screen.getByLabelText('Password'), 'a-long-password');
    await user.click(screen.getByRole('button', { name: 'Sign in' }));

    expect(
      await screen.findByRole('textbox', { name: 'Original battery capacity' }, { timeout: 4000 }),
    ).toHaveValue('');
  });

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

      await fillValid(user);
      await send(user);
      await screen.findByText(
        outcome === 'success' ? /did not include a state of health/ : /Something went wrong/,
        {},
        { timeout: 4000 },
      );

      expect(writes).not.toHaveBeenCalled();
      expect(cookies).not.toHaveBeenCalled();
      logs.forEach((log) => expect(log).not.toHaveBeenCalled());
    },
  );
});
