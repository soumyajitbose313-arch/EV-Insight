import { useQuery } from '@tanstack/react-query';
import { useMemo, useState } from 'react';
import { Link } from 'react-router';

import { PackExplorerSlot } from '@/components/results/PackExplorerSlot';
import { csvColumns, type CsvRun } from '@/features/advanced-analysis/csv';
import {
  ChartCard,
  Distribution,
  PredictionHeatmap,
  median,
  rounded,
  type BatchRow,
} from '@/features/results/BatchCharts';
import { CyclePlot } from '@/features/results/CyclePlot';
import { CycleScenario } from '@/features/results/CycleScenario';
import { formatValue, warningText } from '@/features/results/format';
import { requestModelInformation } from '@/services/advancedAnalysisApi';

const PAGE_SIZE = 25;
const ALL_BATTERIES = '__all';
const UNLABELLED = '__unlabelled';

function BatchTable({
  rows,
  selected,
  page,
  sort,
  onPage,
  onSort,
  onSelect,
}: {
  rows: BatchRow[];
  selected: number | undefined;
  page: number;
  sort: 'file' | 'soh';
  onPage: (next: number) => void;
  onSort: (value: 'file' | 'soh') => void;
  onSelect: (line: number) => void;
}) {
  const offset = page * PAGE_SIZE;
  const shown = rows.slice(offset, offset + PAGE_SIZE);
  return (
    <ChartCard title="Predictions by observation">
      <label className="flex flex-wrap items-center gap-2 text-sm">
        Sort observations
        <select
          value={sort}
          onChange={(event) => onSort(event.currentTarget.value === 'soh' ? 'soh' : 'file')}
          className="rounded-lg border border-border bg-surface p-2"
        >
          <option value="file">CSV order</option>
          <option value="soh">Lowest SOH first</option>
        </select>
      </label>
      {shown.length ? (
        <>
          <div className="overflow-x-auto rounded-xl border border-border">
            <table className="min-w-max text-left text-sm" aria-label="CSV SOH predictions">
              <thead>
                <tr>
                  <th scope="col" className="p-3">
                    CSV line
                  </th>
                  <th scope="col" className="p-3">
                    Battery
                  </th>
                  <th scope="col" className="p-3">
                    Predicted SOH
                  </th>
                  <th scope="col" className="p-3">
                    Warnings
                  </th>
                  {csvColumns.map(({ key, label, unit }) => (
                    <th key={key} scope="col" className="p-3">
                      {label} ({unit})
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {shown.map(({ line, features, soh, batteryLabel, warnings }) => (
                  <tr
                    key={line}
                    className={`border-t border-border ${line === selected ? 'bg-accent-soft' : ''}`}
                  >
                    <th scope="row" className="p-2">
                      <button
                        type="button"
                        aria-label={`Select CSV line ${line}`}
                        aria-pressed={line === selected}
                        className="link inline-flex min-h-10 items-center px-2"
                        onClick={() => onSelect(line)}
                      >
                        {line}
                      </button>
                    </th>
                    <td className="max-w-40 break-words p-3">{batteryLabel || '—'}</td>
                    <td className="p-3 font-mono">{formatValue(soh)}%</td>
                    <td className="max-w-72 whitespace-normal p-3 text-sm">
                      {warnings.length ? warnings.map(warningText).join(' ') : '—'}
                    </td>
                    {csvColumns.map(({ key }) => (
                      <td key={key} className="p-3 font-mono">
                        {formatValue(features[key])}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {rows.length > PAGE_SIZE ? (
            <div className="flex flex-wrap items-center gap-4">
              <button
                type="button"
                disabled={!page}
                className="link disabled:opacity-50"
                onClick={() => onPage(page - 1)}
              >
                Previous rows
              </button>
              <p role="status">
                Rows {offset + 1}–{offset + shown.length} of {rows.length}
              </p>
              <button
                type="button"
                disabled={offset + shown.length >= rows.length}
                className="link disabled:opacity-50"
                onClick={() => onPage(page + 1)}
              >
                Next rows
              </button>
            </div>
          ) : null}
        </>
      ) : (
        <p>No observations match these filters.</p>
      )}
    </ChartCard>
  );
}

export function BatchDashboard({ run }: { run: CsvRun }) {
  const [battery, setBattery] = useState(ALL_BATTERIES);
  const [warningsOnly, setWarningsOnly] = useState(false);
  const [selectedLine, setSelectedLine] = useState<number>();
  const [singleBattery, setSingleBattery] = useState(false);
  const [page, setPage] = useState(0);
  const [sort, setSort] = useState<'file' | 'soh'>('file');
  const model = useQuery({
    queryKey: ['soh-model-info', run.prediction.model_name, run.prediction.model_version],
    queryFn: ({ signal }) => requestModelInformation(signal),
    staleTime: 60_000,
    retry: false,
  });
  const information = model.data?.data;
  const evidence =
    information?.model_version === run.prediction.model_version &&
    information?.model_name === run.prediction.model_name
      ? information
      : undefined;
  const rows = useMemo<BatchRow[]>(
    () =>
      run.rows.map((row, index) => {
        const prediction = run.prediction.predictions[index]!;
        return {
          ...row,
          soh: prediction.predicted_soh_percent,
          warnings: prediction.warnings ?? [],
        };
      }),
    [run],
  );
  const labels = useMemo(
    () => [...new Set(rows.map(({ batteryLabel }) => batteryLabel).filter(Boolean))].toSorted(),
    [rows],
  );
  const filtered = useMemo(
    () =>
      rows.filter((row) => {
        const matchesLabel =
          battery === ALL_BATTERIES ||
          (battery === UNLABELLED ? !row.batteryLabel : row.batteryLabel === battery.slice(1));
        return matchesLabel && (!warningsOnly || row.warnings.length > 0);
      }),
    [battery, rows, warningsOnly],
  );
  const tableRows =
    sort === 'file'
      ? filtered
      : filtered.toSorted((left, right) => left.soh - right.soh || left.line - right.line);
  const chosen = filtered.find(({ line }) => line === selectedLine) ?? filtered[0];
  const bounds = evidence?.scenario_bounds;
  const outside =
    chosen && bounds
      ? csvColumns
          .filter(({ key }) => {
            const range = bounds[key];
            return range && (chosen.features[key] < range.min || chosen.features[key] > range.max);
          })
          .map(({ label }) => label)
      : [];
  const stats = filtered.map(({ soh }) => soh);
  const points = useMemo(
    () =>
      filtered.map((row) => ({
        id: row.line,
        cycle_count: row.features.cycle_count,
        predicted_soh_percent: row.soh,
      })),
    [filtered],
  );
  const oneLabel =
    Boolean(filtered[0]?.batteryLabel) &&
    filtered.every(({ batteryLabel }) => batteryLabel === filtered[0]?.batteryLabel);
  const canDeclareSingle = labels.length <= 1 && rows.some(({ batteryLabel }) => !batteryLabel);
  const connected =
    (oneLabel || (canDeclareSingle && singleBattery)) &&
    new Set(points.map(({ cycle_count }) => cycle_count)).size === points.length &&
    points.length > 1;

  function select(line: number) {
    setSelectedLine(line);
    const index = tableRows.findIndex((row) => row.line === line);
    if (index >= 0) setPage(Math.floor(index / PAGE_SIZE));
  }

  return (
    <div className="space-y-6">
      <section
        className="result-panel space-y-4 border-l-4 border-l-accent p-5 sm:p-7"
        aria-label="CSV run summary"
      >
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="min-w-0">
            <h2 className="text-2xl font-bold">CSV prediction dashboard</h2>
            <p className="break-all text-sm text-muted">{run.fileName}</p>
          </div>
          <Link className="link" to="/advanced-analysis">
            Analyse another CSV
          </Link>
        </div>
        <p className="font-medium">{run.prediction.limitation}</p>
        <p className="break-words text-sm text-muted">
          {run.prediction.model_name} · Model {run.prediction.model_version} ·{' '}
          {run.prediction.prediction_scope}
        </p>
        <p className="text-sm text-muted">
          This batch is available in the current signed-in session. Quick reports and previously
          saved single predictions appear in history.
        </p>
        {run.prediction.warnings?.length ? (
          <ul className="list-disc space-y-1 pl-5 text-sm">
            {run.prediction.warnings.map((warning, index) => (
              <li key={index}>{warningText(warning)}</li>
            ))}
          </ul>
        ) : null}
        {evidence?.held_out_metrics ? (
          <details className="text-sm">
            <summary className="link cursor-pointer font-bold">
              Model evaluation on held-out synthetic batteries
            </summary>
            <p className="mt-2">
              {evidence.held_out_batteries ?? '—'} batteries · {evidence.held_out_rows ?? '—'} rows.
              {typeof evidence.held_out_metrics.mae_pp === 'number'
                ? ` MAE ${rounded(evidence.held_out_metrics.mae_pp)} percentage points.`
                : ''}
              {typeof evidence.held_out_metrics.rmse_pp === 'number'
                ? ` RMSE ${rounded(evidence.held_out_metrics.rmse_pp)} percentage points.`
                : ''}
              {typeof evidence.held_out_metrics.r2 === 'number'
                ? ` R² ${rounded(evidence.held_out_metrics.r2)}.`
                : ''}
            </p>
          </details>
        ) : null}
      </section>

      <section
        aria-label="Batch filters"
        className="result-panel flex flex-wrap items-end gap-4 p-5"
      >
        <label className="grid gap-1 text-sm font-bold">
          Battery filter
          <select
            value={battery}
            onChange={(event) => {
              setBattery(event.currentTarget.value);
              setPage(0);
            }}
            className="max-w-64 rounded-lg border border-border bg-surface p-2"
          >
            <option value={ALL_BATTERIES}>All observations</option>
            {labels.map((label) => (
              <option key={label} value={`:${label}`}>
                {label}
              </option>
            ))}
            {labels.length && rows.some((row) => !row.batteryLabel) ? (
              <option value={UNLABELLED}>Unlabelled observations</option>
            ) : null}
          </select>
        </label>
        <label className="flex min-h-10 items-center gap-2 text-sm">
          <input
            type="checkbox"
            checked={warningsOnly}
            onChange={(event) => {
              setWarningsOnly(event.currentTarget.checked);
              setPage(0);
            }}
          />{' '}
          Per-row warnings only
        </label>
        {canDeclareSingle ? (
          <label className="flex min-h-10 items-center gap-2 text-sm">
            <input
              type="checkbox"
              checked={singleBattery}
              onChange={(event) => setSingleBattery(event.currentTarget.checked)}
            />{' '}
            Observations belong to the same battery
          </label>
        ) : null}
      </section>

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {[
          { label: 'Observations shown', value: `${filtered.length} of ${rows.length}` },
          { label: 'Selected SOH', value: chosen ? `${formatValue(chosen.soh)}%` : '—' },
          { label: 'Batch median', value: stats.length > 1 ? `${rounded(median(stats))}%` : '—' },
          {
            label: 'Batch range',
            value:
              stats.length > 1
                ? `${rounded(Math.min(...stats))}%–${rounded(Math.max(...stats))}%`
                : '—',
          },
        ].map(({ label, value }) => (
          <div className="result-panel p-4" key={label}>
            <p className="text-sm text-muted">{label}</p>
            <p className="mt-1 break-words font-mono text-xl font-bold">{value}</p>
          </div>
        ))}
      </div>
      {stats.length > 1 ? (
        <p className="text-sm text-muted">
          Batch statistics describe the observations shown. A batch can include multiple batteries.
        </p>
      ) : null}

      {chosen ? (
        <>
          <div className="grid items-start gap-5 xl:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)]">
            <ChartCard title="Battery decay view">
              <p className="text-sm text-muted">
                {connected
                  ? 'The line connects model estimates for the same battery, ordered by cycle count.'
                  : 'Points show model estimates from uploaded observations. A trend line requires a single identified battery and distinct cycle counts.'}
              </p>
              <CyclePlot points={points} selected={chosen.line} connected={connected} />
            </ChartCard>
            <ChartCard title={`CSV line ${chosen.line}`}>
              <p className="text-sm text-muted">
                {chosen.batteryLabel || 'Battery label unavailable'}
              </p>
              {outside.length ? (
                <p className="rounded-lg border border-border p-3 text-sm">
                  Outside the observed development range: {outside.join(', ')}.
                </p>
              ) : null}
              <dl className="grid grid-cols-2 gap-3 text-sm">
                {csvColumns.map(({ key, label, unit }) => (
                  <div key={key}>
                    <dt className="text-muted">{label}</dt>
                    <dd className="font-mono font-bold">
                      {formatValue(chosen.features[key])} {unit}
                    </dd>
                  </div>
                ))}
              </dl>
              {chosen.warnings.length ? (
                <ul className="list-disc pl-5 text-sm">
                  {chosen.warnings.map((warning, index) => (
                    <li key={index}>{warningText(warning)}</li>
                  ))}
                </ul>
              ) : null}
            </ChartCard>
          </div>
          <div className="grid gap-5 xl:grid-cols-2">
            <ChartCard title="Prediction distribution">
              <Distribution rows={filtered} selected={chosen.line} onSelect={select} />
            </ChartCard>
            <ChartCard title="Cycle count and temperature heatmap">
              <PredictionHeatmap rows={filtered} selected={chosen.line} onSelect={select} />
            </ChartCard>
          </div>
          <CycleScenario
            key={`${chosen.line}:${evidence?.scenario_bounds ? 'supported' : 'pending'}`}
            row={chosen}
            run={run.prediction}
            model={evidence}
          />
          <PackExplorerSlot
            mode="advanced"
            selectedLine={chosen.line}
            rowNumber={run.rows.findIndex((row) => row.line === chosen.line) + 1}
            ratedCapacityKwh={chosen.features.pack_capacity_kwh}
            caption="Experimental SOH from the selected CSV observation."
            result={{ ...run.prediction, assessment_type: 'advanced_ml_csv' }}
            input={chosen.features}
            metrics={[
              { label: 'Predicted SOH', value: chosen.soh, unit: '%' },
              { label: 'Cycle count', value: chosen.features.cycle_count, unit: 'cycles' },
              { label: 'Average pack voltage', value: chosen.features.voltage_avg_v, unit: 'V' },
            ]}
            warnings={chosen.warnings.map(warningText)}
          />
        </>
      ) : null}

      <BatchTable
        rows={tableRows}
        selected={chosen?.line}
        page={page}
        sort={sort}
        onPage={setPage}
        onSort={(value) => {
          setSort(value);
          setPage(0);
        }}
        onSelect={select}
      />
    </div>
  );
}
