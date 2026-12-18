import { useEffect, useRef, useState, type FormEvent } from 'react';

import { Button } from '@/components/ui/Button';
import { csvColumns } from '@/features/advanced-analysis/csv';
import { ChartCard, type BatchRow } from '@/features/results/BatchCharts';
import { CyclePlot } from '@/features/results/CyclePlot';
import { formatValue, warningText } from '@/features/results/format';
import { requestCycleScenario } from '@/services/advancedAnalysisApi';
import { friendlyApiError } from '@/services/apiError';
import type { CsvPredictionData, CycleScenarioData, SohModelInfo } from '@/types/responses';

export function CycleScenario({
  row,
  run,
  model,
}: {
  row: BatchRow;
  run: CsvPredictionData;
  model: SohModelInfo | undefined;
}) {
  const start = row.features.cycle_count;
  const bounds = model?.scenario_bounds;
  const max = Math.floor(bounds?.cycle_count?.max ?? start);
  const [end, setEnd] = useState(String(Math.min(start + 100, max)));
  const [data, setData] = useState<CycleScenarioData | null>(null);
  const [error, setError] = useState('');
  const [pending, setPending] = useState(false);
  const active = useRef<AbortController | null>(null);
  useEffect(() => () => active.current?.abort(), []);

  const outOfRange = csvColumns.find(({ key }) => {
    const limit = bounds?.[key];
    return !limit || row.features[key] < limit.min || row.features[key] > limit.max;
  });
  const reason =
    !model || model.model_name !== run.model_name || model.model_version !== run.model_version
      ? 'Load model details for this run to check its development ranges.'
      : !bounds
        ? 'This model has no verified development ranges for a scenario.'
        : outOfRange
          ? `${outOfRange.label} is outside the observed development range for this model.`
          : max <= start
            ? 'This observation has reached the maximum observed development cycle count.'
            : '';

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (reason || active.current) return;
    setError('');
    setData(null);
    const cycle = Number(end);
    if (!Number.isSafeInteger(cycle) || cycle <= start || cycle > max) {
      setError(`Enter a whole cycle count above ${start} and no higher than ${max}.`);
      return;
    }
    const controller = new AbortController();
    active.current = controller;
    setPending(true);
    try {
      const response = await requestCycleScenario(row.features, cycle, run, controller.signal);
      if (!controller.signal.aborted) setData(response.data);
    } catch (issue) {
      if (!controller.signal.aborted) setError(friendlyApiError(issue));
    } finally {
      active.current = null;
      if (!controller.signal.aborted) setPending(false);
    }
  }

  return (
    <ChartCard title="What if cycle count increases?">
      <p className="text-sm text-muted">
        Explore CSV line {row.line} by changing cycle count and holding the other seven inputs
        fixed. The dashed curve is a synthetic model scenario. It does not estimate calendar life or
        predict how this battery will age.
      </p>
      {reason ? (
        <p className="text-sm">{reason}</p>
      ) : (
        <form onSubmit={(event) => void submit(event)} className="flex flex-wrap items-end gap-3">
          <label className="grid gap-1 text-sm font-medium">
            Future cycle count
            <input
              type="number"
              value={end}
              min={start + 1}
              max={max}
              step={1}
              required
              disabled={pending}
              onChange={(event) => {
                setEnd(event.currentTarget.value);
                setData(null);
              }}
              className="w-36 rounded-lg border border-border bg-surface px-3 py-2"
            />
          </label>
          <Button type="submit" disabled={pending} aria-busy={pending}>
            {pending ? 'Running scenario…' : 'Run scenario'}
          </Button>
          <p className="w-full text-sm text-muted">
            Available for this row: {formatValue(start + 1)}–{formatValue(max)} cycles within the
            observed development range.
          </p>
        </form>
      )}
      {error ? <p role="alert">{error}</p> : null}
      {data ? (
        <>
          <CyclePlot
            points={data.points.map((point, index) => ({ id: index, ...point }))}
            connected
            scenario
          />
          <details>
            <summary className="link cursor-pointer font-bold">
              Scenario values and warnings
            </summary>
            <ul className="mt-2 list-disc space-y-1 pl-5 text-sm">
              {data.points.map((point) => (
                <li key={point.cycle_count}>
                  {formatValue(point.cycle_count)} cycles ·{' '}
                  {formatValue(point.predicted_soh_percent)}% SOH
                  {point.warnings?.length ? ` · ${point.warnings.map(warningText).join(' ')}` : ''}
                </li>
              ))}
            </ul>
          </details>
        </>
      ) : null}
    </ChartCard>
  );
}
