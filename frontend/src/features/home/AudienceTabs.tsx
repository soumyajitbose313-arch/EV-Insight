import { AnimatePresence, motion } from 'motion/react';
import { useRef, useState, type KeyboardEvent } from 'react';
import { useSearchParams } from 'react-router';

import { Parallax } from '@/components/motion/Parallax';
import { ButtonLink } from '@/components/ui/Button';
import { ArrowIcon } from '@/components/ui/Icon';
import { Picture } from '@/components/ui/Picture';
import { ExampleTiles } from '@/features/home/ExampleTiles';
import { SectionHeading } from '@/features/home/SectionHeading';
import { usePrefersReducedMotion } from '@/hooks/useMediaQuery';
import type { PictureName } from '@/lib/pictures';
import { DURATION, EASE } from '@/styles/motion';

type Audience = {
  id: string;
  label: string;
  headline: string;
  text: string;
  picture: PictureName;
  to: string;
  action: string;
};

const audiences: readonly [Audience, ...Audience[]] = [
  {
    id: 'buyer',
    label: 'Buyer',
    headline: 'Check the battery before you inspect the car.',
    text: 'Ask the seller for a measured capacity and its source. Compare it with the original capacity to see how much is left, and what range that could mean for your driving.',
    picture: 'battery-1',
    to: '/quick-assessment',
    action: 'Start Quick Assessment',
  },
  {
    id: 'seller',
    label: 'Seller',
    headline: 'Give buyers a clear battery summary.',
    text: 'Enter your measured capacity with its source and date. The result shows the estimate on one page, next to the assumptions and limits behind it.',
    picture: 'battery-3d',
    to: '/quick-assessment',
    action: 'Start Quick Assessment',
  },
];

/** Chosen with ?for=, so a tab can be linked to. These are not roles or accounts. */
export function AudienceTabs() {
  const [params, setParams] = useSearchParams();
  const reduced = usePrefersReducedMotion();
  const tabsRef = useRef<HTMLDivElement>(null);
  const [direction, setDirection] = useState(1);

  const found = audiences.findIndex((audience) => audience.id === params.get('for'));
  const index = found === -1 ? 0 : found;
  const current = audiences[index] ?? audiences[0];

  const select = (next: number) => {
    const audience = audiences[next];
    if (!audience || next === index) return;
    setDirection(next > index ? 1 : -1);
    setParams({ for: audience.id }, { replace: true, preventScrollReset: true });
    tabsRef.current?.querySelectorAll('button')[next]?.focus({ preventScroll: true });
  };

  const onKeyDown = (event: KeyboardEvent) => {
    const last = audiences.length - 1;
    const next = {
      ArrowRight: index === last ? 0 : index + 1,
      ArrowLeft: index === 0 ? last : index - 1,
      Home: 0,
      End: last,
    }[event.key];
    if (next === undefined) return;
    event.preventDefault();
    select(next);
  };

  return (
    <section id="who-is-it-for" aria-labelledby="audience-title" className="section shell">
      <SectionHeading
        id="audience-title"
        eyebrow="Who is it for"
        title="One method, two points of view."
      />

      <div
        ref={tabsRef}
        role="tablist"
        aria-labelledby="audience-title"
        className="mb-8 inline-grid grid-cols-2 rounded-full border border-border bg-surface p-1"
      >
        {audiences.map((audience, position) => {
          const selected = position === index;
          return (
            <button
              key={audience.id}
              type="button"
              role="tab"
              id={`audience-tab-${audience.id}`}
              aria-selected={selected}
              aria-controls="audience-panel"
              tabIndex={selected ? 0 : -1}
              className={`relative isolate rounded-full px-5 py-2.5 font-bold transition-colors sm:px-8 ${selected ? 'text-accent-contrast' : 'text-muted hover:text-text'}`}
              onClick={() => select(position)}
              onKeyDown={onKeyDown}
            >
              {selected ? (
                <motion.span
                  layoutId="audience-highlight"
                  aria-hidden="true"
                  className="absolute inset-0 -z-10 rounded-full bg-accent"
                  transition={{ duration: DURATION.panel, ease: EASE }}
                />
              ) : null}
              {audience.label}
            </button>
          );
        })}
      </div>

      <div
        role="tabpanel"
        id="audience-panel"
        aria-labelledby={`audience-tab-${current.id}`}
        className="grid gap-8 lg:grid-cols-[5fr_7fr] lg:items-center lg:gap-14"
      >
        <motion.div
          key={current.id}
          className="space-y-6 lg:min-h-80"
          initial={{ opacity: 0, x: direction * 48 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: DURATION.panel, ease: EASE }}
        >
          <h3 className="text-3xl sm:text-4xl">{current.headline}</h3>
          <p className="text-lg text-muted">{current.text}</p>
          <ButtonLink to={current.to}>
            {current.action} <ArrowIcon />
          </ButtonLink>
        </motion.div>

        <div className="space-y-4">
          <div className="card edge-glow aspect-video">
            <AnimatePresence initial={false}>
              <motion.div
                key={current.id}
                className="absolute inset-0"
                initial={
                  reduced
                    ? { opacity: 0 }
                    : { clipPath: direction > 0 ? 'inset(0 0 0 100%)' : 'inset(0 100% 0 0)' }
                }
                animate={reduced ? { opacity: 1 } : { clipPath: 'inset(0 0 0 0%)' }}
                // Stays underneath until the new picture has covered it.
                exit={{ opacity: 0.99, zIndex: -1 }}
                transition={{ duration: DURATION.wipe, ease: EASE }}
              >
                <Parallax>
                  <Picture name={current.picture} sizes="(min-width: 64rem) 45rem, 100vw" />
                </Parallax>
              </motion.div>
            </AnimatePresence>
          </div>
          <ExampleTiles />
        </div>
      </div>
    </section>
  );
}
