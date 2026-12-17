import type { ReactNode } from 'react';

import type { CsvObservation } from '@/features/advanced-analysis/csv';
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
    <section className="result-panel min-w-0 space-y-3 p-5 sm:p-6">
      <h3 className="text-xl font-bold">{title}</h3>
      {children}
    </section>
  );
}

type Band = { low: number; high: number; last: boolean };
function bands(values: number[], count: number) {
  const min = Math.min(...values);
  const max = Math.max(...values);
  const step = (max - min) / count;
  return Array.from({ length: count }, (_, index): Band => ({
    low: min + index * step,
    high: index === count - 1 ? max : min + (index + 1) * step,
    last: index === count - 1,
  }));
}

function inBand(value: number, band: Band) {
  return value >= band.low && (band.last ? value <= band.high : value < band.high);
}

const bandLabel = (band: Band) => `${rounded(band.low)}–${rounded(band.high)}`;

export function Distribution({
  rows,
  selected,
  onSelect,
}: {
  rows: BatchRow[];
  selected: number;
  onSelect: (line: number) => void;
}) {
  if (rows.length < 2 || rows.every(({ soh }) => soh === rows[0]?.soh)) {
    return (
      <p className="text-sm text-muted">
        At least two different predictions are needed to show a spread.
      </p>
    );
  }
  const buckets = bands(
    rows.map(({ soh }) => soh),
    5,
  ).map((band) => ({
    band,
    observations: rows.filter(({ soh }) => inBand(soh, band)),
  }));
  const max = Math.max(...buckets.map(({ observations }) => observations.length));
  return (
    <div className="space-y-2">
      <p className="text-sm text-muted">
        Observation count by predicted SOH band. Choose a band to focus its first observation.
      </p>
      <ul className="space-y-2">
        {buckets.map(({ band, observations }, index) => (
          <li key={index}>
            <button
              type="button"
              disabled={!observations.length}
              aria-pressed={observations.some(({ line }) => line === selected)}
              onClick={() => {
                if (observations[0]) onSelect(observations[0].line);
              }}
              className="grid min-h-10 w-full grid-cols-[6rem_1fr_2rem] items-center gap-2 rounded-lg px-2 text-left text-sm aria-pressed:bg-accent-soft"
            >
              <span>{bandLabel(band)}%</span>
              <span aria-hidden="true" className="h-3 rounded-full bg-surface-raised">
                <span
                  className="block h-full rounded-full bg-accent"
                  style={{ width: `${(observations.length / max) * 100}%` }}
                />
              </span>
              <span className="font-mono">{observations.length}</span>
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}

export function PredictionHeatmap({
  rows,
  selected,
  onSelect,
}: {
  rows: BatchRow[];
  selected: number;
  onSelect: (line: number) => void;
}) {
  const temperature = rows.map((row) => row.features.avg_ambient_temp_c);
  const cycles = rows.map((row) => row.features.cycle_count);
  if (rows.length < 4 || new Set(temperature).size < 2 || new Set(cycles).size < 2) {
    return (
      <p className="text-sm text-muted">
        This view needs at least four observations across different temperatures and cycle counts.
      </p>
    );
  }

  const temperatureBands = bands(temperature, 3);
  const cycleBands = bands(cycles, 3);
  const minimum = Math.min(...rows.map(({ soh }) => soh));
  const span = Math.max(...rows.map(({ soh }) => soh)) - minimum || 1;

  return (
    <>
      <p className="text-sm text-muted">
        Cell values show median predicted SOH and observation count. Colour is relative to this
        selection. Choose a cell to focus its first observation.
      </p>
      <div className="overflow-x-auto">
        <table className="w-full min-w-72 text-left text-xs">
          <caption className="sr-only">
            Median predicted SOH by cycle count and ambient temperature
          </caption>
          <thead>
            <tr>
              <th scope="col" className="p-2">
                Cycles / °C
              </th>
              {temperatureBands.map((band, index) => (
                <th scope="col" key={index} className="p-2">
                  {bandLabel(band)}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {cycleBands.map((cycle, rowIndex) => (
              <tr key={rowIndex}>
                <th scope="row" className="p-2">
                  {bandLabel(cycle)}
                </th>
                {temperatureBands.map((temp, columnIndex) => {
                  const group = rows.filter(
                    ({ features }) =>
                      inBand(features.cycle_count, cycle) &&
                      inBand(features.avg_ambient_temp_c, temp),
                  );
                  const first = group[0];
                  const value = first ? median(group.map(({ soh }) => soh)) : null;
                  return (
                    <td key={columnIndex} className="p-1">
                      {value !== null && first ? (
                        <button
                          type="button"
                          aria-pressed={group.some(({ line }) => line === selected)}
                          aria-label={`${bandLabel(cycle)} cycles, ${bandLabel(temp)} degrees, ${formatValue(value)} percent median, ${group.length} observations`}
                          className="min-h-12 w-full rounded-md border border-border p-1 aria-pressed:ring-2 aria-pressed:ring-accent"
                          style={{
                            backgroundColor: `color-mix(in srgb, var(--accent) ${10 + (22 * (value - minimum)) / span}%, var(--surface))`,
                          }}
                          onClick={() => onSelect(first.line)}
                        >
                          <span className="block font-bold">{rounded(value)}%</span>
                          <span>n={group.length}</span>
                        </button>
                      ) : (
                        <span className="block rounded-md border border-border p-2 text-center text-muted">
                          —
                        </span>
                      )}
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}
