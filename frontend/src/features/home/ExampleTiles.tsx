import type { MotionValue } from 'motion/react';

import { CountUp, ScrubbedNumber } from '@/components/motion/CountUp';

// Fixed decorative text, not data: the worked example used across the Home page.
const tiles = [
  { value: 40, unit: 'kWh', label: 'Original capacity' },
  { value: 34, unit: 'kWh', label: 'Measured capacity' },
  { value: 85, unit: '%', label: 'SOH' },
] as const;

type ExampleTilesProps = {
  /** Ties the numbers to scroll progress. Without it they count up once. */
  scrub?: { progress: MotionValue<number>; range: readonly [number, number] };
};

export function ExampleTiles({ scrub }: ExampleTilesProps) {
  return (
    <figure>
      <figcaption className="mb-3 text-sm font-bold text-muted">
        Illustrative example, not a real result
      </figcaption>
      <dl className="grid grid-cols-3 gap-2 sm:gap-3">
        {tiles.map(({ value, unit, label }) => (
          <div
            key={label}
            className="flex flex-col-reverse justify-end gap-1 rounded-xl border border-border bg-surface p-3 text-text sm:p-4"
          >
            <dt className="text-xs text-muted sm:text-sm">{label}</dt>
            <dd className="font-mono text-xl font-bold whitespace-nowrap tabular-nums sm:text-3xl">
              {scrub ? (
                <ScrubbedNumber value={value} progress={scrub.progress} range={scrub.range} />
              ) : (
                <CountUp value={value} />
              )}
              <span className="text-sm text-muted sm:text-base"> {unit}</span>
            </dd>
          </div>
        ))}
      </dl>
    </figure>
  );
}
