import { useId, useState } from 'react';

import { formatValue, isNumber } from '@/features/results/format';

export type ChartPoint = { label: string; value: number };

/** One measure from the response. Values are drawn as given, never derived. */
export type ChartSeries = {
  id: string;
  title: string;
  unit: string;
  points: readonly ChartPoint[];
};

export type ResultChartsProps = {
  /** Supplied by the backend response only. Missing or empty: the empty state. */
  series?: readonly ChartSeries[] | undefined;
};

function BarChart({ series }: { series: ChartSeries }) {
  const id = useId();
  const [showTable, setShowTable] = useState(false);
  const drawable = series.points.filter((point) => isNumber(point.value));
  // A zero baseline, so bar length is honest for positive and negative values alike.
  const low = Math.min(0, ...drawable.map((point) => point.value));
  const high = Math.max(0, ...drawable.map((point) => point.value));
  const span = high - low || 1;
  const zero = ((0 - low) / span) * 100;

  return (
    <figure aria-labelledby={`${id}-title`} className="result-panel space-y-4 p-5">
      <figcaption id={`${id}-title`} className="font-bold">
        {series.title} <span className="font-normal text-muted">({series.unit})</span>
      </figcaption>

      {/* Bars are decoration for sighted readers; the same values are in the list and table. */}
      <ul className="space-y-2.5">
        {series.points.map((point, index) => {
          const valid = isNumber(point.value);
          const start = valid ? Math.min(zero, ((point.value - low) / span) * 100) : 0;
          const width = valid ? Math.abs(((point.value - 0) / span) * 100) : 0;
          return (
            <li
              key={`${point.label}-${index}`}
              className="group grid grid-cols-[minmax(4rem,8rem)_1fr_auto] items-center gap-3 rounded-md text-sm hover:bg-panel-raised"
              title={`${point.label}: ${valid ? `${formatValue(point.value)} ${series.unit}` : 'not a number'}`}
            >
              <span className="truncate text-muted">{point.label}</span>
              <svg aria-hidden="true" className="h-3 w-full overflow-visible">
                <line x1={`${zero}%`} x2={`${zero}%`} y1="-2" y2="14" className="stroke-border" />
                {valid ? (
                  <rect
                    x={`${start}%`}
                    y="1"
                    width={`${Math.max(width, 0.5)}%`}
                    height="10"
                    rx="4"
                    className="fill-accent transition-opacity group-hover:opacity-80"
                  />
                ) : null}
              </svg>
              <span className="font-mono font-bold tabular-nums">
                {valid ? formatValue(point.value) : 'Not a number'}
              </span>
            </li>
          );
        })}
      </ul>

      <button
        type="button"
        className="link text-sm font-bold"
        aria-expanded={showTable}
        aria-controls={`${id}-table`}
        onClick={() => setShowTable((shown) => !shown)}
      >
        {showTable ? 'Hide table' : 'Show as table'}
      </button>
      {/* Scrolls inside its own focusable box on narrow screens. */}
      <div
        id={`${id}-table`}
        hidden={!showTable}
        role="region"
        aria-label={`${series.title}, table`}
        // eslint-disable-next-line jsx-a11y/no-noninteractive-tabindex
        tabIndex={0}
        className="overflow-x-auto"
      >
        <table className="w-full text-left text-sm">
          <caption className="sr-only">{series.title}</caption>
          <thead>
            <tr className="border-b border-border">
              <th scope="col" className="py-2 pr-4">
                Item
              </th>
              <th scope="col" className="py-2">
                Value ({series.unit})
              </th>
            </tr>
          </thead>
          <tbody>
            {series.points.map((point, index) => (
              <tr key={`${point.label}-${index}`} className="border-b border-border last:border-0">
                <td className="py-2 pr-4">{point.label}</td>
                <td className="py-2 font-mono">
                  {isNumber(point.value) ? formatValue(point.value) : 'Not a number'}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </figure>
  );
}

/**
 * Charts slot. Draws only what the response supplies; with nothing supplied it
 * shows its empty state and makes no request.
 */
export function ResultCharts({ series }: ResultChartsProps) {
  const withData = (series ?? []).filter((item) => item.points.length > 0);

  return (
    <section aria-labelledby="charts-title" className="space-y-4">
      <h2 id="charts-title" className="text-2xl">
        Charts
      </h2>
      {withData.length === 0 ? (
        <div className="result-panel p-6">
          <p className="font-bold">No chart data in this result.</p>
          <p className="mt-1 text-sm text-muted">
            Charts appear here only when the backend response includes chart data.
          </p>
        </div>
      ) : (
        <div className="grid gap-4 lg:grid-cols-2">
          {withData.map((item) => (
            <BarChart key={item.id} series={item} />
          ))}
        </div>
      )}
    </section>
  );
}
