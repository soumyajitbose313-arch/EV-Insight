import { useState, type ReactNode } from 'react';

import { csvColumns, type CsvObservation } from '@/features/advanced-analysis/csv';
import { formatValue } from '@/features/results/format';
import type { ApiWarning } from '@/types/responses';

export type BatchRow = CsvObservation & { soh: number; warnings: ApiWarning[] };

export const rounded = (value: number) =>
  new Intl.NumberFormat('en', { maximumFractionDigits: 2 }).format(value);

export function median(numbers: number[]) {
  const values = numbers.toSorted((first, second) => first - second);
  const middle = Math.floor(values.length / 2);
  return values.length % 2 ? values[middle]! : (values[middle - 1]! + values[middle]!) / 2;
}

export function ChartCard({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section aria-label={title} className="result-panel min-w-0 space-y-3 p-5 sm:p-6">
      <h3 className="text-xl font-bold">{title}</h3>
      {children}
    </section>
  );
}

function nameOf(row: BatchRow) {
  return row.batteryLabel || `Observation ${row.line}`;
}

export function PredictedSohHistogram({
  rows,
  selected,
  onSelect,
}: {
  rows: BatchRow[];
  selected: number;
  onSelect: (line: number) => void;
}) {
  if (!rows.length) return <p className="text-sm text-muted">No prediction data is available.</p>;

  const values = rows.map(({ soh }) => soh);
  const rawMin = Math.min(...values);
  const rawMax = Math.max(...values);
  const min = Math.min(0, rawMin);
  const max = Math.max(100, rawMax);
  const count = 5;
  const width = (max - min) / count || 1;
  const bins = Array.from({ length: count }, (_, index) => {
    const low = min + index * width;
    const high = index === count - 1 ? max : low + width;
    const observations = rows.filter(({ soh }) =>
      soh >= low && (index === count - 1 ? soh <= high : soh < high),
    );
    return { low, high, observations };
  });

  const maximum = Math.max(...bins.map(({ observations }) => observations.length), 1);
  const chartHeight = 220;
  const chartWidth = 620;
  const left = 42;
  const right = 12;
  const top = 12;
  const bottom = 44;
  const plotWidth = chartWidth - left - right;
  const plotHeight = chartHeight - top - bottom;
  const barWidth = plotWidth / bins.length;

  return (
    <div className="space-y-3">
      <p className="text-sm leading-6 text-muted">
        Predicted SOH is grouped into upload-wide intervals. Bar height is the number of observations
        in that interval.
      </p>
      <div className="overflow-x-auto">
        <svg
          viewBox={`0 0 ${chartWidth} ${chartHeight}`}
          className="h-auto min-w-[560px] w-full"
          role="img"
          aria-label="Distribution of predicted SOH"
        >
          {[0, maximum / 2, maximum].map((tick) => {
            const y = top + plotHeight - (tick / maximum) * plotHeight;
            return (
              <g key={tick}>
                <line x1={left} x2={chartWidth - right} y1={y} y2={y} stroke="var(--border)" />
                <text x={left - 8} y={y + 4} textAnchor="end" className="fill-muted text-xs">
                  {Math.round(tick)}
                </text>
              </g>
            );
          })}
          {bins.map((bin, index) => {
            const binCount = bin.observations.length;
            const height = (binCount / maximum) * plotHeight;
            const x = left + index * barWidth + 5;
            const y = top + plotHeight - height;
            const selectedInBin = bin.observations.some(({ line }) => line === selected);
            return (
              <g
                key={`${bin.low}-${bin.high}`}
                role="button"
                tabIndex={0}
                aria-label={`${rounded(bin.low)} to ${rounded(bin.high)} percent, ${binCount} observations`}
                onClick={() => {
                  if (bin.observations[0]) onSelect(bin.observations[0].line);
                }}
                onKeyDown={(event) => {
                  if ((event.key === 'Enter' || event.key === ' ') && bin.observations[0]) {
                    onSelect(bin.observations[0].line);
                  }
                }}
                className="cursor-pointer"
              >
                <rect
                  x={x}
                  y={y}
                  width={Math.max(2, barWidth - 10)}
                  height={height}
                  rx="4"
                  fill={selectedInBin ? 'var(--accent)' : 'var(--accent-soft)'}
                  stroke={selectedInBin ? 'var(--accent)' : 'var(--border)'}
                />
                <text
                  x={x + (barWidth - 10) / 2}
                  y={Math.max(top + 12, y - 6)}
                  textAnchor="middle"
                  className="fill-text text-xs font-bold"
                >
                  {binCount}
                </text>
                <text
                  x={x + (barWidth - 10) / 2}
                  y={chartHeight - 12}
                  textAnchor="middle"
                  className="fill-muted text-[10px]"
                >
                  {rounded(bin.low)}–{rounded(bin.high)}
                </text>
              </g>
            );
          })}
        </svg>
      </div>
      <p className="text-xs text-muted">SOH (%)</p>
    </div>
  );
}

export function CycleSohScatter({
  rows,
  selected,
  onSelect,
}: {
  rows: BatchRow[];
  selected: number;
  onSelect: (line: number) => void;
}) {
  if (!rows.length) return null;
  const [hovered, setHovered] = useState<BatchRow | null>(null);
  const width = 620;
  const height = 280;
  const left = 58;
  const right = 18;
  const top = 18;
  const bottom = 44;
  const xValues = rows.map(({ features }) => features.cycle_count);
  const yValues = rows.map(({ soh }) => soh);
  const xMin = Math.min(...xValues);
  const xMax = Math.max(...xValues) === xMin ? xMin + 1 : Math.max(...xValues);
  const yMin = Math.min(...yValues, 0) < 0 ? Math.min(...yValues, 0) - 2 : 0;
  const yMax = Math.max(...yValues, 100) > 100 ? Math.max(...yValues, 100) + 2 : 100;
  const x = (value: number) =>
    left + ((value - xMin) / (xMax - xMin)) * (width - left - right);
  const y = (value: number) =>
    height - bottom - ((value - yMin) / (yMax - yMin)) * (height - top - bottom);

  const meanX = xValues.reduce((sum, value) => sum + value, 0) / xValues.length;
  const meanY = yValues.reduce((sum, value) => sum + value, 0) / yValues.length;
  const denominator = xValues.reduce((sum, value) => sum + (value - meanX) ** 2, 0);
  const slope = denominator
    ? xValues.reduce(
        (sum, value, index) => sum + (value - meanX) * (yValues[index]! - meanY),
        0,
      ) / denominator
    : 0;
  const intercept = meanY - slope * meanX;
  const trendStart = slope * xMin + intercept;
  const trendEnd = slope * xMax + intercept;
  const ticks = [
    yMin,
    yMin + (yMax - yMin) / 4,
    yMin + (yMax - yMin) / 2,
    yMin + (yMax - yMin) * 0.75,
    yMax,
  ];

  return (
    <div className="space-y-3">
      <p className="text-sm leading-6 text-muted">
        Each point is one uploaded observation. The dashed line is a least-squares direction for
        this CSV only; it is not an aging forecast.
      </p>
      <div className="overflow-x-auto">
        <svg
          viewBox={`0 0 ${width} ${height}`}
          className="h-auto min-w-[560px] w-full"
          role="img"
          aria-label="Predicted SOH versus cycle count"
        >
          {ticks.map((tick) => (
            <g key={tick}>
              <line x1={left} x2={width - right} y1={y(tick)} y2={y(tick)} stroke="var(--border)" />
              <text x={left - 10} y={y(tick) + 4} textAnchor="end" className="fill-muted text-xs">
                {rounded(tick)}%
              </text>
            </g>
          ))}
          {rows.length > 1 ? (
            <line
              x1={x(xMin)}
              y1={y(trendStart)}
              x2={x(xMax)}
              y2={y(trendEnd)}
              stroke="var(--text-muted)"
              strokeDasharray="7 7"
              strokeWidth="2"
            />
          ) : null}
          {rows.map((row) => (
            <g
              key={row.line}
              role="button"
              tabIndex={0}
              aria-label={`${nameOf(row)}, ${formatValue(row.soh)} percent SOH, ${formatValue(row.features.cycle_count)} cycles`}
              onClick={() => onSelect(row.line)}
              onMouseEnter={() => setHovered(row)}
              onMouseLeave={() => setHovered(null)}
              onFocus={() => setHovered(row)}
              onBlur={() => setHovered(null)}
              onKeyDown={(event) => {
                if (event.key === 'Enter' || event.key === ' ') onSelect(row.line);
              }}
              className="cursor-pointer"
            >
              {row.line === selected ? (
                <circle cx={x(row.features.cycle_count)} cy={y(row.soh)} r="12" fill="var(--accent-soft)" stroke="var(--accent)" />
              ) : null}
              <circle
                cx={x(row.features.cycle_count)}
                cy={y(row.soh)}
                r={row.line === selected ? 7 : 5}
                fill={row.soh < 0 || row.soh > 100 ? 'var(--text-muted)' : 'var(--accent)'}
                stroke="var(--surface)"
                strokeWidth="2"
              />
            </g>
          ))}
          <text x={left} y={height - 8} className="fill-muted text-xs">{formatValue(xMin)} cycles</text>
          <text x={width - right} y={height - 8} textAnchor="end" className="fill-muted text-xs">{formatValue(xMax)} cycles</text>
        </svg>
      </div>
      <div
        role="status"
        className="min-h-11 rounded-lg border border-border bg-surface px-3 py-2 text-sm"
      >
        {hovered ? (
          <span>
            <strong>{nameOf(hovered)}</strong> · {formatValue(hovered.features.cycle_count)} cycles ·{' '}
            <strong>{formatValue(hovered.soh)}% predicted SOH</strong>
          </span>
        ) : (
          <span className="text-muted">Hover or focus a point to inspect it.</span>
        )}
      </div>
    </div>
  );
}

function rank(values: number[]) {
  const sorted = [...values].map((value, index) => ({ value, index })).sort((a, b) => a.value - b.value);
  const ranks = new Array(values.length).fill(0);
  let start = 0;
  while (start < sorted.length) {
    let end = start;
    while (end + 1 < sorted.length && sorted[end + 1]!.value === sorted[start]!.value) end++;
    const rank = (start + 1 + end + 1) / 2;
    for (let index = start; index <= end; index++) ranks[sorted[index]!.index] = rank;
    start = end + 1;
  }
  return ranks;
}

function spearman(left: number[], right: number[]) {
  if (left.length < 2 || left.length !== right.length) return null;
  const first = rank(left);
  const second = rank(right);
  const meanFirst = first.reduce((sum, value) => sum + value, 0) / first.length;
  const meanSecond = second.reduce((sum, value) => sum + value, 0) / second.length;
  const covariance = first.reduce(
    (sum, value, index) => sum + (value - meanFirst) * (second[index]! - meanSecond),
    0,
  );
  const varianceFirst = first.reduce((sum, value) => sum + (value - meanFirst) ** 2, 0);
  const varianceSecond = second.reduce((sum, value) => sum + (value - meanSecond) ** 2, 0);
  if (!varianceFirst || !varianceSecond) return null;
  return covariance / Math.sqrt(varianceFirst * varianceSecond);
}

export function PredictedSohCorrelation({ rows }: { rows: BatchRow[] }) {
  const soh = rows.map(({ soh }) => soh);
  const correlations = csvColumns.map(({ key, label }) => {
    const values = rows.map((row) => row.features[key]);
    return { key, label, value: spearman(values, soh) };
  });
  if (rows.length < 3) {
    return (
      <p className="text-sm text-muted">
        At least three observations are needed to calculate a useful feature-to-SOH relationship.
      </p>
    );
  }

  return (
    <div className="space-y-4">
      <p className="text-sm leading-6 text-muted">
        Spearman rank correlation shows monotonic association inside this upload. It does not prove
        causation and becomes unreliable with few observations or repeated feature values.
      </p>
      <div className="grid gap-2">
        {correlations.map(({ key, label, value }) => {
          const intensity = value === null ? 0 : Math.round(Math.abs(value) * 100);
          const isNegative = value !== null && value < 0;
          return (
            <div key={key} className="grid grid-cols-[minmax(8rem,1fr)_minmax(8rem,1.4fr)_4rem] items-center gap-3 text-sm">
              <span className="text-muted">{label}</span>
              <div className="h-3 bg-surface-raised">
                <div
                  className={`h-full ${isNegative ? 'ml-auto bg-muted' : 'bg-accent'}`}
                  style={{ width: `${intensity}%` }}
                />
              </div>
              <span className="text-right font-mono font-bold">
                {value === null ? '—' : `${value >= 0 ? '+' : ''}${rounded(value)}`}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
}
