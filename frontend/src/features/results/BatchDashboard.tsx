import { useQuery } from '@tanstack/react-query';
import { useEffect, useMemo, useState, type ReactNode } from 'react';
import { Link } from 'react-router';

import { PackExplorerSlot } from '@/components/results/PackExplorerSlot';
import { csvColumns, type CsvRun } from '@/features/advanced-analysis/csv';
import {
  CycleSohScatter,
  PredictedSohCorrelation,
  PredictedSohHistogram,
  median,
  rounded,
  type BatchRow,
} from '@/features/results/BatchCharts';
import { formatValue, warningText } from '@/features/results/format';
import { requestCycleDecay, requestModelInformation } from '@/services/advancedAnalysisApi';
import { downloadAdvancedReport } from '@/services/advancedReportPdf';
import { Button } from '@/components/ui/Button';

type Tab = 'overview' | 'comparison' | 'decay' | 'evidence' | 'records';

function nameOf(row: BatchRow) {
  return row.batteryLabel || `Observation ${row.line}`;
}

function statusOf(value: number) {
  if (value < 0 || value > 100) return 'Review output';
  if (value >= 90) return 'Strong estimate';
  if (value >= 70) return 'Stable estimate';
  if (value >= 50) return 'Moderate estimate';
  return 'Low estimate';
}

function average(values: number[]) {
  return values.length ? values.reduce((sum, value) => sum + value, 0) / values.length : null;
}

function TabButton({
  id,
  active,
  onClick,
  children,
}: {
  id: Tab;
  active: boolean;
  onClick: (tab: Tab) => void;
  children: ReactNode;
}) {
  return (
    <button
      type="button"
      role="tab"
      aria-selected={active}
      onClick={() => onClick(id)}
      className={`min-h-11 border-b-2 px-4 text-sm font-bold ${
        active ? 'border-accent text-accent-strong' : 'border-transparent text-muted'
      }`}
    >
      {children}
    </button>
  );
}

function PlainBar({ value, label, warning = false }: { value: number; label: string; warning?: boolean }) {
  const position = Math.max(2, Math.min(100, (value / 110) * 100));
  return (
    <div className="grid grid-cols-[10rem_1fr_5rem] items-center gap-3">
      <span className="truncate text-sm">{label}</span>
      <div className="h-2 bg-surface-raised">
        <div
          className={`h-full ${warning ? 'bg-muted' : 'bg-accent'}`}
          style={{ width: `${position}%` }}
        />
      </div>
      <span className="text-right font-mono text-sm font-bold">{formatValue(value)}%</span>
    </div>
  );
}

function EvidenceCell({
  title,
  text,
  open = false,
}: {
  title: string;
  text: string;
  open?: boolean;
}) {
  return (
    <details open={open} className="border-t border-border py-4">
      <summary className="cursor-pointer font-bold">{title}</summary>
      <p className="mt-3 max-w-3xl text-sm leading-7 text-muted">{text}</p>
    </details>
  );
}

function BatteryDecayChart({ run, row }: { run: CsvRun; row: BatchRow }) {
  const [points, setPoints] = useState<{ cycle_count: number; predicted_soh_percent: number }[]>([]);
  const [hovered, setHovered] = useState<{ cycle_count: number; predicted_soh_percent: number } | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    const controller = new AbortController();
    const uploadedCycle = Math.max(0, Math.round(row.features.cycle_count));
    const endCycle = Math.min(5000, Math.max(500, uploadedCycle + 167));
    setLoading(true);
    setError('');
    void requestCycleDecay(
      row.features,
      endCycle,
      uploadedCycle,
      run.prediction,
      controller.signal,
    )
      .then((response) => {
        if (!controller.signal.aborted) setPoints(response.data.points);
      })
      .catch((issue: unknown) => {
        if (!controller.signal.aborted) setError(issue instanceof Error ? issue.message : 'Decay prediction could not be generated.');
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => controller.abort();
  }, [row, run.prediction]);

  if (loading) return <p role="status" className="text-sm text-muted">Generating model-predicted decay curve…</p>;
  if (error) return <p role="alert" className="text-sm">{error}</p>;
  if (!points.length) return <p className="text-sm text-muted">No decay predictions are available.</p>;

  const width = 720;
  const height = 300;
  const left = 58;
  const right = 24;
  const top = 18;
  const bottom = 44;
  const xValues = points.map(({ cycle_count }) => cycle_count);
  const yValues = points.map(({ predicted_soh_percent }) => predicted_soh_percent);
  const xMin = Math.min(...xValues);
  const xMax = Math.max(...xValues);
  const yMin = Math.min(...yValues, 0) < 0 ? Math.min(...yValues, 0) - 2 : 0;
  const yMax = Math.max(...yValues, 100) > 100 ? Math.max(...yValues, 100) + 2 : 100;
  const x = (value: number) =>
    left + ((value - xMin) / (xMax - xMin || 1)) * (width - left - right);
  const y = (value: number) =>
    height - bottom - ((value - yMin) / (yMax - yMin || 1)) * (height - top - bottom);
  const yTicks = [
    yMin,
    yMin + (yMax - yMin) / 4,
    yMin + (yMax - yMin) / 2,
    yMin + (yMax - yMin) * 0.75,
    yMax,
  ];
  const path = points
    .map((point, index) => `${index ? 'L' : 'M'} ${x(point.cycle_count)} ${y(point.predicted_soh_percent)}`)
    .join(' ');
  const areaPath = `${path} L ${x(points[points.length - 1]!.cycle_count)} ${height - bottom} L ${x(points[0]!.cycle_count)} ${height - bottom} Z`;
  const uploaded = points.find(({ cycle_count }) => cycle_count === row.features.cycle_count);

  return (
    <div className="space-y-3">
      <p className="text-sm leading-6 text-muted">
        Model-generated projected SOH while cycle count changes and the other seven uploaded inputs stay fixed.
        This is a scenario, not a real battery aging measurement or a warranty forecast.
      </p>
      <div className="overflow-x-auto">
        <svg
          viewBox={`0 0 ${width} ${height}`}
          className="h-auto min-w-[620px] w-full"
          role="img"
          aria-label="Battery decay prediction by cycle count"
        >
          {yTicks.map((tick) => (
            <g key={tick}>
              <line x1={left} x2={width - right} y1={y(tick)} y2={y(tick)} stroke="var(--border)" />
              <text x={left - 10} y={y(tick) + 4} textAnchor="end" className="fill-muted text-xs">
                {rounded(tick)}%
              </text>
            </g>
          ))}
          <path d={areaPath} fill="var(--accent-soft)" opacity="0.7" />
          <path d={path} fill="none" stroke="var(--accent)" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
          {points.map((point) => (
            <g
              key={point.cycle_count}
              role="button"
              tabIndex={0}
              aria-label={`${point.cycle_count} cycles, ${formatValue(point.predicted_soh_percent)} percent predicted SOH`}
              onMouseEnter={() => setHovered(point)}
              onMouseLeave={() => setHovered(null)}
              onFocus={() => setHovered(point)}
              onBlur={() => setHovered(null)}
              onClick={() => setHovered(point)}
              className="cursor-pointer"
            >
              <circle
                cx={x(point.cycle_count)}
                cy={y(point.predicted_soh_percent)}
                r={uploaded?.cycle_count === point.cycle_count ? 7 : 4}
                fill={uploaded?.cycle_count === point.cycle_count ? 'var(--accent)' : 'var(--surface)'}
                stroke="var(--accent)"
                strokeWidth="2"
              />
            </g>
          ))}
          <text x={left} y={height - 8} className="fill-muted text-xs">{formatValue(xMin)} cycles</text>
          <text x={width - right} y={height - 8} textAnchor="end" className="fill-muted text-xs">{formatValue(xMax)} cycles</text>
        </svg>
      </div>
      <div role="status" className="min-h-11 rounded-lg border border-border bg-surface px-3 py-2 text-sm">
        {hovered
          ? `${formatValue(hovered.cycle_count)} cycles · ${formatValue(hovered.predicted_soh_percent)}% predicted SOH`
          : 'Hover or focus a point to inspect the projected SOH.'}
      </div>
    </div>
  );
}

export function BatchDashboard({ run }: { run: CsvRun }) {
  const [tab, setTab] = useState<Tab>('overview');
  const [selectedLine, setSelectedLine] = useState<number>();
  const [warningOnly, setWarningOnly] = useState(false);
  const [battery, setBattery] = useState('__all');

  const model = useQuery({
    queryKey: ['soh-model-info', run.prediction.model_name, run.prediction.model_version],
    queryFn: ({ signal }) => requestModelInformation(signal),
    staleTime: 60_000,
    retry: false,
  });

  const evidence = model.data?.data;
  const rows = useMemo<BatchRow[]>(
    () =>
      run.rows.map((row, index) => ({
        ...row,
        soh: run.prediction.predictions[index]!.predicted_soh_percent,
        warnings: run.prediction.predictions[index]?.warnings ?? [],
      })),
    [run],
  );

  const labels = [...new Set(rows.map(({ batteryLabel }) => batteryLabel).filter(Boolean))];
  const filtered = rows.filter((row) => {
    const matchesBattery = battery === '__all' || row.batteryLabel === battery.slice(1);
    return matchesBattery && (!warningOnly || row.warnings.length > 0);
  });
  const chosen = filtered.find(({ line }) => line === selectedLine) ?? filtered[0];
  const values = filtered.map(({ soh }) => soh);
  const avg = average(values);
  const med = values.length ? median(values) : null;
  const low = values.length ? Math.min(...values) : null;
  const high = values.length ? Math.max(...values) : null;
  const outCount = values.filter((value) => value < 0 || value > 100).length;

  const ranked = [...filtered].sort((left, right) => right.soh - left.soh);
  const highest = ranked[0];
  const lowest = ranked[ranked.length - 1];

  const outside = chosen && evidence?.scenario_bounds
    ? csvColumns
        .filter(({ key }) => {
          const range = evidence.scenario_bounds?.[key];
          return range && (chosen.features[key] < range.min || chosen.features[key] > range.max);
        })
        .map(({ label }) => label)
    : [];

  return (
    <div className="grid min-h-[70vh] gap-0 overflow-hidden rounded-2xl border border-border bg-panel xl:grid-cols-[14rem_minmax(0,1fr)]">
      <aside className="border-b border-border p-4 xl:border-r xl:border-b-0">
        <p className="eyebrow">Batch workspace</p>
        <nav className="mt-4 grid grid-cols-2 gap-1 xl:grid-cols-1" aria-label="Dashboard sections">
          {([
            ['overview', 'Summary'],
            ['comparison', 'Compare'],
            ['decay', 'Battery decay'],
            ['evidence', 'Evidence'],
            ['records', 'Data table'],
          ] as const).map(([id, label]) => (
            <button
              key={id}
              type="button"
              onClick={() => setTab(id)}
              aria-current={tab === id ? 'page' : undefined}
              className={`min-h-11 rounded-lg px-3 text-left text-sm font-bold ${
                tab === id ? 'bg-accent-soft text-accent-strong' : 'text-muted'
              }`}
            >
              {label}
            </button>
          ))}
        </nav>
        <div className="mt-6 hidden border-t border-border pt-4 xl:block">
          <p className="text-xs text-muted">Current file</p>
          <p className="mt-1 break-words text-sm font-bold">{run.fileName}</p>
          <p className="mt-2 text-xs text-muted">{run.prediction.model_name} · v{run.prediction.model_version}</p>
        </div>
      </aside>

      <main className="min-w-0">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border px-5 py-4">
          <div>
            <p className="text-xs text-muted">Advanced analysis</p>
            <h1 className="text-2xl font-bold">Prediction workspace</h1>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <label className="flex items-center gap-2 text-sm">
              <span className="text-muted">Battery</span>
              <select
                aria-label="Battery filter"
                value={battery}
                onChange={(event) => {
                  setBattery(event.currentTarget.value);
                  setSelectedLine(undefined);
                }}
                className="max-w-52 rounded-lg border border-border bg-surface p-2"
              >
                <option value="__all">All observations</option>
                {labels.map((label) => (
                  <option key={label} value={`:${label}`}>{label}</option>
                ))}
              </select>
            </label>
            <label className="flex min-h-11 items-center gap-2 text-sm">
              <input
                type="checkbox"
                checked={warningOnly}
                onChange={(event) => {
                  setWarningOnly(event.currentTarget.checked);
                  setSelectedLine(undefined);
                }}
              />
              Warnings
            </label>
            <Button
              type="button"
              variant="outline"
              onClick={() => void downloadAdvancedReport(run)}
            >
              Download PDF
            </Button>
            <Link className="link inline-flex min-h-11 items-center" to="/advanced-analysis">
              New upload
            </Link>
          </div>
        </div>

        <div className="grid gap-0 border-b border-border sm:grid-cols-5" aria-label="Workspace metrics">
          {[
            ['Rows', `${filtered.length}/${rows.length}`],
            ['Average', avg === null ? '—' : `${rounded(avg)}%`],
            ['Median', med === null ? '—' : `${rounded(med)}%`],
            [
              'Range',
              low === null
                ? '—'
                : low === high
                  ? `${rounded(low)}%`
                  : `${rounded(low)}–${rounded(high!)}%`,
            ],
            ['Review', `${outCount}`],
          ].map(([label, value]) => (
            <div key={label} className="border-b border-border px-5 py-4 sm:border-r sm:border-b-0">
              <p className="text-xs text-muted">{label}</p>
              <p className="mt-1 font-mono font-bold">{value}</p>
            </div>
          ))}
        </div>

        <div role="tabpanel" className="p-5 sm:p-7">
          {tab === 'overview' && chosen ? (
            <div className="grid gap-8 xl:grid-cols-[16rem_minmax(0,1fr)]">
              <aside className="border-b border-border pb-6 xl:border-r xl:border-b-0 xl:pr-7">
                <p className="text-xs text-muted">Selected observation</p>
                <h2 className="mt-2 break-words text-2xl font-bold">{nameOf(chosen)}</h2>
                <p className="mt-6 font-mono text-6xl font-bold">{formatValue(chosen.soh)}%</p>
                <p className="mt-2 text-sm font-bold text-accent-strong">{statusOf(chosen.soh)}</p>
                {chosen.warnings.length ? (
                  <div className="mt-5 space-y-2 text-sm">
                    {chosen.warnings.map((warning, index) => (
                      <p key={index} className="border-l-2 border-accent pl-3 text-muted">
                        {warningText(warning)}
                      </p>
                    ))}
                  </div>
                ) : (
                  <p className="mt-5 text-sm text-muted">No row-level warning.</p>
                )}
              </aside>
              <div className="min-w-0">
                <div className="flex items-center justify-between border-b border-border pb-3">
                  <h3 className="font-bold">SOH ranking</h3>
                  <p className="text-xs text-muted">Highest to lowest</p>
                </div>
                <div className="mt-5 space-y-4">
                  {[...ranked].map((row) => (
                    <button
                      type="button"
                      key={row.line}
                      onClick={() => setSelectedLine(row.line)}
                      className={`block w-full text-left ${row.line === chosen.line ? 'opacity-100' : 'opacity-80'}`}
                    >
                      <PlainBar
                        value={row.soh}
                        label={nameOf(row)}
                        warning={row.soh < 0 || row.soh > 100}
                      />
                    </button>
                  ))}
                </div>
                {highest && lowest ? (
                  <p className="mt-6 border-t border-border pt-4 text-sm leading-7 text-muted">
                    <strong className="text-text">{nameOf(highest)}</strong> is the highest at{' '}
                    {formatValue(highest.soh)}%. <strong className="text-text">{nameOf(lowest)}</strong>{' '}
                    is the lowest at {formatValue(lowest.soh)}%.
                  </p>
                ) : null}
              </div>
            </div>
          ) : null}

          {tab === 'comparison' && chosen ? (
            <div className="space-y-8">
              <div className="grid gap-8 2xl:grid-cols-[1.2fr_0.8fr]">
                <section>
                  <div className="border-b border-border pb-3">
                    <h2 className="font-bold">Predicted SOH distribution</h2>
                  </div>
                  <div className="mt-5">
                    <PredictedSohHistogram
                      rows={filtered}
                      selected={chosen.line}
                      onSelect={setSelectedLine}
                    />
                  </div>
                </section>
                <section>
                  <div className="border-b border-border pb-3">
                    <h2 className="font-bold">Selected observation profile</h2>
                  </div>
                  <dl className="mt-5 divide-y divide-border border-y border-border">
                    {csvColumns.map(({ key, label, unit }) => (
                      <div key={key} className="flex items-center justify-between gap-4 py-3 text-sm">
                        <dt className="text-muted">{label}</dt>
                        <dd className="font-mono font-bold">{formatValue(chosen.features[key])} {unit}</dd>
                      </div>
                    ))}
                  </dl>
                </section>
              </div>

              <div className="grid gap-8 2xl:grid-cols-[1.2fr_0.8fr]">
                <section>
                  <div className="border-b border-border pb-3">
                    <h2 className="font-bold">SOH versus cycle count</h2>
                  </div>
                  <div className="mt-5">
                    <CycleSohScatter
                      rows={filtered}
                      selected={chosen.line}
                      onSelect={setSelectedLine}
                    />
                  </div>
                </section>
                <section>
                  <div className="border-b border-border pb-3">
                    <h2 className="font-bold">Feature-to-SOH rank relationships</h2>
                  </div>
                  <div className="mt-5">
                    <PredictedSohCorrelation rows={filtered} />
                  </div>
                </section>
              </div>
            </div>
          ) : null}

          {tab === 'decay' && chosen ? (
            <section>
              <div className="border-b border-border pb-3">
                <h2 className="text-xl font-bold">Battery decay projection</h2>
                <p className="mt-1 text-sm text-muted">
                  Selected observation: {nameOf(chosen)} · {formatValue(chosen.features.cycle_count)} uploaded cycles
                </p>
              </div>
              <div className="mt-5">
                <BatteryDecayChart run={run} row={chosen} />
              </div>
            </section>
          ) : null}

          {tab === 'evidence' ? (
            <section>
              <h2 className="text-xl font-bold">Evidence and interpretation</h2>
              <div className="mt-4">
                <EvidenceCell
                  open
                  title="What this result represents"
                  text="EV Insight outputs an experimental SOH estimate from the eight synthetic-pack model features. It does not provide a real-battery diagnosis, safety inspection, warranty decision, or guaranteed used-EV condition."
                />
                <EvidenceCell
                  title="How to read 0–100%"
                  text={`${outCount} observation${outCount === 1 ? '' : 's'} in the current selection returned outside 0–100%. EV Insight preserves the original model value and marks it for review rather than silently changing it.`}
                />
                <EvidenceCell
                  title="Development support"
                  text={
                    evidence?.held_out_metrics
                      ? `Held-out synthetic context: ${evidence.held_out_batteries ?? '—'} batteries, ${evidence.held_out_rows ?? '—'} rows, MAE ${typeof evidence.held_out_metrics.mae_pp === 'number' ? rounded(evidence.held_out_metrics.mae_pp) : '—'} percentage points, R² ${typeof evidence.held_out_metrics.r2 === 'number' ? rounded(evidence.held_out_metrics.r2) : '—'}.`
                      : 'Model evaluation context is not currently available.'
                  }
                />
                {outside.length ? (
                  <EvidenceCell
                    title="Selected-input support note"
                    text={`The selected observation is outside the verified observed development range for: ${outside.join(', ')}. This is a model-support warning, not a physical battery diagnosis.`}
                  />
                ) : null}
              </div>
            </section>
          ) : null}

          {tab === 'records' ? (
            <section>
              <div className="overflow-x-auto border border-border">
                <table className="min-w-max text-left text-sm" aria-label="CSV SOH predictions">
                  <thead>
                    <tr>
                      <th scope="col" className="p-3">Observation</th>
                      <th scope="col" className="p-3">SOH</th>
                      <th scope="col" className="p-3">Status</th>
                      {csvColumns.map(({ key, label, unit }) => (
                        <th key={key} scope="col" className="p-3">{label} ({unit})</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {filtered.map((row) => (
                      <tr
                        key={row.line}
                        className={`border-t border-border ${row.line === chosen?.line ? 'bg-accent-soft' : ''}`}
                      >
                        <th scope="row" className="p-3">
                          <button
                            type="button"
                            aria-label={`Select CSV line ${row.line}`}
                            onClick={() => setSelectedLine(row.line)}
                            className="link"
                          >
                            {nameOf(row)}
                          </button>
                        </th>
                        <td className="p-3 font-mono font-bold">{formatValue(row.soh)}%</td>
                        <td className="p-3">{statusOf(row.soh)}</td>
                        {csvColumns.map(({ key }) => (
                          <td key={key} className="p-3 font-mono">{formatValue(row.features[key])}</td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>
          ) : null}

          {tab === 'overview' || tab === 'comparison' || tab === 'decay' || tab === 'evidence' || tab === 'records' ? (
            <section className="mt-8 border-t border-border pt-6">
              <p className="text-xs font-bold uppercase tracking-[0.16em] text-muted">Upload report</p>
              <p className="mt-2 max-w-4xl text-sm leading-7">
                This report covers only <strong>{rows.length} observations</strong> from the current
                CSV. The average prediction is <strong>{avg === null ? 'unavailable' : `${rounded(avg)}%`}</strong>,
                {' '}the median is <strong>{med === null ? 'unavailable' : `${rounded(med)}%`}</strong>,
                {' '}and <strong>{outCount}</strong> predictions require range review.
              </p>
            </section>
          ) : null}
        </div>
      </main>

      {chosen ? (
        <div className="xl:col-span-2">
          <PackExplorerSlot
            mode="advanced"
            selectedLine={chosen.line}
            rowNumber={run.rows.findIndex((row) => row.line === chosen.line) + 1}
            ratedCapacityKwh={chosen.features.pack_capacity_kwh}
            selectedSoh={chosen.soh}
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
        </div>
      ) : null}
    </div>
  );
}
