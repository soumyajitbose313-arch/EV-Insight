import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it } from 'vitest';

import { ESTIMATE_NOTICE } from '@/components/results/EstimateNotice';
import { PackExplorerSlot } from '@/components/results/PackExplorerSlot';
import { ResultAnalysisPanel } from '@/components/results/ResultAnalysisPanel';
import { ResultCharts } from '@/components/results/ResultCharts';
import { HEALTH_BAND_NOTICE } from '@/lib/healthBand';
import { mockHealth, renderApp } from '@/test/renderApp';
import type { AdvancedPredictionData } from '@/services/advancedAnalysisContract';
import type { QuickAssessmentData } from '@/types/responses';

// Test fixtures only. The running app never contains sample results.
const quick = (data: QuickAssessmentData) => ({ quick: { data } });
const advanced = (data: AdvancedPredictionData) => ({ advanced: { data } });

const FULL: QuickAssessmentData = {
  method: 'capacity_ratio',
  soh_percent: 85,
  original_capacity_kwh: 40,
  current_measured_capacity_kwh: 34,
  estimated_remaining_capacity_kwh: 34,
  usable_energy_kwh: 27.2,
  range_estimates_km: { mixed: 170 },
  warnings: [{ code: 'RANGE_IS_ESTIMATE', message: 'Real range varies with conditions.' }],
  limitations: ['Depends on the supplied measurement.'],
};

const heading = (name: string) =>
  screen.findByRole('heading', { level: 1, name }, { timeout: 4000 });

beforeEach(() => mockHealth());

describe('empty states', () => {
  it.each([
    ['/quick-assessment/results', 'Quick Assessment Results', 'No Quick Assessment result yet'],
    ['/advanced-analysis/results', 'Advanced Analysis Results', 'No Advanced Analysis result yet'],
    ['/dashboard/results', 'Results', 'No Quick Assessment result yet'],
  ])('%s shows its empty state with a link back', async (path, title, empty) => {
    renderApp(path);
    await heading(title);

    expect(screen.getByRole('heading', { name: empty })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /^Go to / })).toBeInTheDocument();
  });

  it('switches the Results page between Quick and Advanced', async () => {
    const user = userEvent.setup();
    renderApp('/dashboard/results');
    await heading('Results');

    await user.click(screen.getByRole('tab', { name: 'Advanced' }));

    expect(screen.getByRole('tab', { name: 'Advanced' })).toHaveAttribute('aria-selected', 'true');
    expect(screen.getByRole('heading', { name: 'No Advanced Analysis result yet' })).toBeVisible();
    expect(
      screen.getByText('Trained on synthetic data. Not validated on real vehicles.'),
    ).toBeVisible();
  });

  it('shows empty latest-result cards on the dashboard', async () => {
    renderApp('/dashboard');
    await heading('Choose how to start.');

    expect(screen.getAllByText(/No result yet/)).toHaveLength(2);
    expect(screen.getByText('Experimental')).toBeInTheDocument();
  });
});

describe('reserved sections without data', () => {
  it('the analysis panel says it is not connected, for idle and unavailable', () => {
    const { rerender } = render(<ResultAnalysisPanel status="idle" />);
    expect(screen.getByText('Analysis summary is not connected yet')).toBeInTheDocument();
    rerender(<ResultAnalysisPanel status="unavailable" />);
    expect(screen.getByText('Analysis summary is not connected yet')).toBeInTheDocument();
    expect(screen.queryByText('AI-generated summary, not advice')).not.toBeInTheDocument();
  });

  it('the analysis panel shows a supplied summary as text, labelled, with the limitations', () => {
    render(
      <ResultAnalysisPanel
        status="ready"
        generatedBy="Summary service"
        summary={{ headline: '<b>Headline</b>', points: ['Point one'], caveats: ['Caveat one'] }}
      />,
    );

    expect(screen.getByText('AI-generated summary, not advice')).toBeInTheDocument();
    // Rendered as text, never as HTML.
    expect(screen.getByRole('heading', { name: '<b>Headline</b>' })).toBeInTheDocument();
    expect(screen.getByRole('complementary', { name: 'Limitations' })).toBeInTheDocument();
  });

  it('the charts show their empty state without series, and no chart', () => {
    const { rerender } = render(<ResultCharts />);
    expect(screen.getByText('No chart data in this result.')).toBeInTheDocument();
    rerender(<ResultCharts series={[{ id: 'a', title: 'A', unit: 'km', points: [] }]} />);
    expect(screen.getByText('No chart data in this result.')).toBeInTheDocument();
    expect(screen.queryByRole('figure')).not.toBeInTheDocument();
  });

  it('the charts draw supplied values unchanged, with a table alternative', async () => {
    const user = userEvent.setup();
    render(
      <ResultCharts
        series={[
          {
            id: 'range',
            title: 'Range by profile',
            unit: 'km',
            points: [
              { label: 'City', value: 181.25 },
              { label: 'Highway', value: 142 },
            ],
          },
        ]}
      />,
    );

    const figure = screen.getByRole('figure', { name: /Range by profile/ });
    expect(figure).toHaveTextContent('181.25');
    await user.click(screen.getByRole('button', { name: 'Show as table' }));
    const table = screen.getByRole('table');
    expect(within(table).getByRole('cell', { name: '181.25' })).toBeInTheDocument();
    expect(screen.getByRole('region', { name: 'Range by profile, table' })).toHaveAttribute(
      'tabindex',
      '0',
    );
  });

  it('the pack explorer is an empty reserved container', () => {
    render(<PackExplorerSlot />);
    expect(screen.getByRole('heading', { name: 'Pack explorer' })).toBeInTheDocument();
    expect(screen.getByText('Reserved for an interactive battery view')).toBeInTheDocument();
    expect(document.querySelector('svg, canvas, img, button')).toBeNull();
  });

  it('the results page makes no request for them', async () => {
    // Only the two health checks are mocked; any other request fails the test.
    renderApp('/dashboard/results');
    await heading('Results');
    expect(screen.getByRole('heading', { name: 'Result analysis' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Charts' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Pack explorer' })).toBeInTheDocument();
  });
});

describe('Quick result', () => {
  it('shows every figure as returned, the formula and the sentence', async () => {
    renderApp('/dashboard/results', { results: quick(FULL) });
    await heading('Results');

    expect(screen.getByTestId('formula')).toHaveTextContent(
      '34 kWh measured / 40 kWh original = 85%',
    );
    expect(
      screen.getByText(/The measured capacity is 34 kWh, which is 85% of the original 40 kWh\./),
    ).toBeInTheDocument();
    const spoken = (text: string) => screen.getAllByText(text, { selector: '.sr-only' });
    expect(spoken('27.2')).not.toHaveLength(0);
    expect(spoken('170')).not.toHaveLength(0);
    expect(screen.getByText('Real range varies with conditions.')).toBeInTheDocument();
    expect(screen.getByText('Depends on the supplied measurement.')).toBeInTheDocument();
  });

  it('hides the formula when the response lacks the numbers', async () => {
    renderApp('/quick-assessment/results', { results: quick({ soh_percent: 85 }) });
    await heading('Quick Assessment Results');

    expect(screen.queryByTestId('formula')).not.toBeInTheDocument();
    expect(screen.getByText('The returned state of health is 85%.')).toBeInTheDocument();
  });

  it('never clamps or rounds SOH', async () => {
    renderApp('/quick-assessment/results', {
      results: quick({ ...FULL, soh_percent: 105.123, current_measured_capacity_kwh: 42.0492 }),
    });
    await heading('Quick Assessment Results');

    expect(screen.getByTestId('formula')).toHaveTextContent('= 105.123%');
  });

  it.each([
    ['/quick-assessment/results', 'Quick Assessment Results', quick(FULL)],
    ['/quick-assessment/results', 'Quick Assessment Results', quick({})],
    ['/advanced-analysis/results', 'Advanced Analysis Results', advanced({})],
    [
      '/advanced-analysis/results',
      'Advanced Analysis Results',
      advanced({ predicted_soh_percent: 80 }),
    ],
  ])('always shows the same fixed line under the result on %s', async (path, title, results) => {
    renderApp(path, { results, healthTone: true });
    await heading(title);

    expect(screen.getByTestId('estimate-notice')).toHaveTextContent(ESTIMATE_NOTICE);
    expect(screen.getByTestId('estimate-notice')).toBeVisible();
  });
});

describe('health colour band', () => {
  it('colours the SOH with icon and words when the flag is on', async () => {
    renderApp('/quick-assessment/results', { results: quick(FULL), healthTone: true });
    await heading('Quick Assessment Results');

    const chip = screen.getByText('Good remaining capacity');
    expect(chip).toHaveAttribute('data-health', 'good');
    expect(chip.querySelector('svg')).not.toBeNull();
    expect(screen.getByText(HEALTH_BAND_NOTICE)).toBeInTheDocument();
  });

  it('shows "check the measurement" and the warning above 100', async () => {
    renderApp('/quick-assessment/results', {
      results: quick({ soh_percent: 105, warnings: ['Measured capacity is above the original.'] }),
      healthTone: true,
    });
    await heading('Quick Assessment Results');

    expect(screen.getByText('Check the measurement')).toBeInTheDocument();
    expect(screen.getByText('Measured capacity is above the original.')).toBeInTheDocument();
    expect(screen.getByText('105', { selector: '.sr-only' })).toBeInTheDocument();
  });

  it.each([
    [100, 'good'],
    [70, 'good'],
    [69.99, 'moderate'],
    [30, 'moderate'],
    [29.99, 'low'],
    [0, 'low'],
    [-1, 'check'],
    [105, 'check'],
  ])(
    'colours an Advanced prediction of %s as %s, with the experimental label',
    async (soh, band) => {
      renderApp('/advanced-analysis/results', {
        results: advanced({ predicted_soh_percent: soh }),
        healthTone: true,
      });
      await heading('Advanced Analysis Results');

      const panel = screen.getByTestId('prediction-panel');
      expect(panel).toHaveAttribute('data-health', band);
      expect(within(panel).getByText('Experimental')).toBeInTheDocument();
      expect(within(panel).getByText(String(soh), { selector: '.sr-only' })).toBeInTheDocument();
    },
  );

  it('turns every colour off with the flag, keeping the number', async () => {
    renderApp('/advanced-analysis/results', {
      results: advanced({ predicted_soh_percent: 20 }),
      healthTone: false,
    });
    await heading('Advanced Analysis Results');

    expect(screen.getByTestId('prediction-panel')).toHaveAttribute('data-health', 'neutral');
    expect(screen.getByText('20', { selector: '.sr-only' })).toBeInTheDocument();
    expect(screen.queryByText('Low remaining capacity')).not.toBeInTheDocument();
    expect(screen.queryByText(HEALTH_BAND_NOTICE)).not.toBeInTheDocument();
  });

  it('colours the dashboard card too', async () => {
    renderApp('/dashboard', { results: quick({ soh_percent: 25 }), healthTone: true });
    await heading('Choose how to start.');

    expect(screen.getByText('Low remaining capacity')).toBeInTheDocument();
  });
});

describe('logout', () => {
  it('clears the in-memory results and returns Home', async () => {
    const user = userEvent.setup();
    const router = renderApp('/dashboard', { results: quick(FULL) });
    await heading('Choose how to start.');
    expect(screen.queryAllByText(/No result yet/)).toHaveLength(1);

    await user.click(screen.getAllByRole('button', { name: 'Logout' })[0]!);
    expect(router.state.location.pathname).toBe('/');

    // Signed out now, so the dashboard asks for a sign in first.
    await router.navigate('/dashboard');
    await waitFor(() => expect(router.state.location.pathname).toBe('/sign-in'));
    await user.type(await screen.findByLabelText('Name', {}, { timeout: 4000 }), 'Sam');
    await user.type(screen.getByLabelText('Email address'), 'sam@example.com');
    await user.type(screen.getByLabelText('Password'), 'a-long-password');
    await user.click(screen.getByRole('button', { name: 'Sign in' }));

    await heading('Choose how to start.');
    expect(screen.getAllByText(/No result yet/)).toHaveLength(2);
  });
});
