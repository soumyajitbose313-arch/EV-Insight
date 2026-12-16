import { usePrefersReducedMotion } from '@/hooks/useMediaQuery';

const words = [
  'Measured capacity',
  'Usable energy',
  'Range estimate',
  'Source and date',
  'Clear limits',
];

function Words({ copy = false }: { copy?: boolean }) {
  return (
    <ul
      aria-hidden={copy}
      className="flex flex-1 shrink-0 flex-wrap items-center justify-around motion-safe:flex-nowrap"
    >
      {words.map((word) => (
        <li key={word} className="flex items-center gap-8 px-4 whitespace-nowrap sm:gap-12 sm:px-6">
          <span className="font-display text-xl font-semibold tracking-tight sm:text-3xl">
            {word}
          </span>
          <span aria-hidden="true" className="size-2 rotate-45 bg-accent" />
        </li>
      ))}
    </ul>
  );
}

/** Plain method words, not data. The second copy makes the loop seamless. */
export function MethodTicker({ stopped }: { stopped: boolean }) {
  const reduced = usePrefersReducedMotion();

  return (
    <section
      aria-label="What the method covers"
      className="ticker texture edge-glow overflow-hidden border-y py-6"
      data-paused={stopped}
    >
      <div className="ticker-track">
        <Words />
        {reduced ? null : <Words copy />}
      </div>
    </section>
  );
}
