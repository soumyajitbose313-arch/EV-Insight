import { useId } from 'react';

import { formatValue, isNumber } from '@/features/results/format';

export function CapacityComparison({ rated, measured }: { rated?: number | undefined; measured?: number | undefined }) {
  const title = useId();
  if (!isNumber(rated) || !isNumber(measured) || rated <= 0 || measured <= 0) return null;

  const max = Math.max(rated, measured);
  const figures = [
    { label: 'Original rated capacity', value: rated, note: 'Rated energy capacity when the battery was new.' },
    { label: 'Current measured capacity', value: measured, note: 'Full-charge capacity supplied from the current measurement.' },
  ];
  return (
    <figure className="result-panel space-y-4 p-5 sm:p-6" aria-labelledby={title}>
      <figcaption id={title} className="text-xl font-bold">Capacity comparison</figcaption>
      <p className="text-sm text-muted">The bars use the same scale from zero. Select either bar for its definition.</p>
      {figures.map(({ label, value, note }, index) => (
        <details key={label} className="rounded-lg bg-surface p-2">
          <summary className="cursor-pointer list-none rounded-md [&::-webkit-details-marker]:hidden" title={`${formatValue(value)} kWh`}>
            <span className="mb-2 flex flex-wrap justify-between gap-2 text-sm">
              <span>{label}</span><span className="font-mono font-bold">{formatValue(value)} kWh</span>
            </span>
            <span aria-hidden="true" className="block h-4 overflow-hidden rounded-full bg-surface-raised">
              <span className={`block h-full rounded-full ${index ? 'bg-accent' : 'bg-muted'}`}
                style={{ width: `${value / max * 100}%` }} />
            </span>
          </summary>
          <p className="mt-2 text-sm text-muted">{note}</p>
        </details>
      ))}
    </figure>
  );
}
