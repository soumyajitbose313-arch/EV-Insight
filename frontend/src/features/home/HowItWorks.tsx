import { motion, useScroll, useTransform, type MotionValue } from 'motion/react';
import { useRef } from 'react';

import { Reveal } from '@/components/motion/Reveal';
import { ExampleTiles } from '@/features/home/ExampleTiles';
import { useMediaQuery } from '@/hooks/useMediaQuery';
import { DISTANCE } from '@/styles/motion';

const steps = [
  {
    title: 'Enter',
    text: 'Type the original capacity, the measured capacity, the current charge and your energy use.',
  },
  {
    title: 'Review',
    text: 'See SOH, usable energy and range, with every assumption and warning beside them.',
  },
  {
    title: 'Understand',
    text: 'Read what the estimate covers, and what it leaves out.',
  },
] as const;

/** Longer than the outline of any glyph below, in SVG units. */
const OUTLINE = 170;

const parts = [
  { text: 'SOH', x: 0, y: 92 },
  { text: '=', x: 104, y: 92 },
  { text: 'current', x: 167, y: 58 },
  { text: 'original', x: 154, y: 122 },
  { text: '× 100', x: 384, y: 92 },
] as const;

/** Each outline is drawn, then filled. Without `progress` it is simply shown. */
function Formula({ progress }: { progress?: MotionValue<number> }) {
  const still = useTransform(() => progress?.get() ?? 1);
  const offset = useTransform(still, [0, 0.22], [OUTLINE, 0]);
  const fill = useTransform(still, [0.16, 0.28], [0, 1]);
  const line = useTransform(still, [0.04, 0.2], [0, 1]);

  return (
    <svg
      role="img"
      aria-label="SOH equals current capacity divided by original capacity, times 100"
      viewBox="-2 12 524 126"
      className="w-full max-w-2xl font-mono text-accent-strong"
    >
      {parts.map((part) => (
        <motion.text
          key={part.text}
          x={part.x}
          y={part.y}
          fontSize="44"
          fontWeight="700"
          fill="currentColor"
          stroke="currentColor"
          strokeWidth="1"
          style={{ strokeDasharray: OUTLINE, strokeDashoffset: offset, fillOpacity: fill }}
        >
          {part.text}
        </motion.text>
      ))}
      <motion.path
        d="M150 76h220"
        stroke="currentColor"
        strokeWidth="3"
        style={{ pathLength: line }}
      />
    </svg>
  );
}

function StepText({ index }: { index: number }) {
  const step = steps[index];
  return (
    <div className="flex gap-5">
      <span
        aria-hidden="true"
        className="flex size-12 shrink-0 items-center justify-center rounded-full border border-accent font-mono font-bold text-accent-strong"
      >
        {index + 1}
      </span>
      <div>
        <h3 className="mb-1 text-2xl">{step?.title}</h3>
        <p className="text-lg text-muted">{step?.text}</p>
      </div>
    </div>
  );
}

function ScrubbedStep({ index, progress }: { index: number; progress: MotionValue<number> }) {
  const start = 0.5 + index * 0.14;
  const opacity = useTransform(progress, [start, start + 0.12], [0, 1]);
  const y = useTransform(progress, [start, start + 0.12], [DISTANCE.reveal, 0]);

  return (
    <motion.li style={{ opacity, y }}>
      <StepText index={index} />
    </motion.li>
  );
}

function Heading() {
  return (
    <div className="space-y-4">
      <p className="eyebrow">How it works</p>
      <h2 id="how-title" className="text-title">
        One formula, shown in full.
      </h2>
    </div>
  );
}

/** Stays in place while the visitor scrolls through the explanation. */
function Pinned() {
  const ref = useRef<HTMLElement>(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start 40%', 'end end'] });

  return (
    <section ref={ref} aria-labelledby="how-title" className="relative h-[280vh]">
      <div className="shell sticky top-0 grid h-screen grid-cols-2 items-center gap-16 pt-(--header-height)">
        <div className="space-y-10">
          <Heading />
          <Formula progress={scrollYProgress} />
          <ExampleTiles scrub={{ progress: scrollYProgress, range: [0.26, 0.48] }} />
        </div>
        <ol className="space-y-12">
          {steps.map((step, index) => (
            <ScrubbedStep key={step.title} index={index} progress={scrollYProgress} />
          ))}
        </ol>
      </div>
    </section>
  );
}

function Plain() {
  return (
    <section aria-labelledby="how-title" className="section shell space-y-10">
      <Reveal>
        <Heading />
      </Reveal>
      <Reveal>
        <Formula />
      </Reveal>
      <ExampleTiles />
      <ol className="space-y-8">
        {steps.map((step, index) => (
          <li key={step.title}>
            <Reveal>
              <StepText index={index} />
            </Reveal>
          </li>
        ))}
      </ol>
    </section>
  );
}

export function HowItWorks() {
  const pinned = useMediaQuery(
    '(min-width: 64rem) and (min-height: 43rem) and (prefers-reduced-motion: no-preference)',
  );
  return pinned ? <Pinned /> : <Plain />;
}
