import type { ReactNode } from 'react';

import { PageContainer } from '@/components/layout/PageContainer';
import { PageHeader } from '@/components/layout/PageHeader';
import { Reveal } from '@/components/motion/Reveal';
import { GlassCard } from '@/components/ui/GlassCard';
import { Icon } from '@/components/ui/Icon';
import { useDocumentTitle } from '@/hooks/useDocumentTitle';

function Section({ id, title, children }: { id: string; title: string; children: ReactNode }) {
  return (
    <Reveal className="max-w-3xl">
      <GlassCard className="p-6 sm:p-8">
        <section aria-labelledby={id} className="space-y-5">
          <h2 id={id} className="text-2xl">
            {title}
          </h2>
          {children}
        </section>
      </GlassCard>
    </Reveal>
  );
}

type Term = { term: string; text: string; formula?: string };

function Terms({ items }: { items: readonly Term[] }) {
  return (
    <dl className="divide-y divide-border">
      {items.map((item) => (
        <div key={item.term} className="space-y-1.5 py-4 first:pt-0 last:pb-0">
          <dt className="font-bold">{item.term}</dt>
          <dd className="text-muted">{item.text}</dd>
          {item.formula ? (
            <dd className="rounded-xl border border-accent bg-accent-soft p-4 font-bold">
              {item.formula}
            </dd>
          ) : null}
        </div>
      ))}
    </dl>
  );
}

const NUMBERS: readonly Term[] = [
  {
    term: 'Capacity',
    text: 'How much energy the battery can hold, in kilowatt-hours (kWh). The original capacity is what it held when new. The measured capacity is what it holds now.',
  },
  {
    term: 'State of health (SOH)',
    text: 'How much of the original capacity is left, as a percentage. Compare two figures of the same kind: both usable capacity or both total capacity.',
    formula: 'State of health = measured capacity divided by original capacity, multiplied by 100.',
  },
  {
    term: 'Usable energy',
    text: 'How much energy is available to drive on. It depends on what the battery can hold now and on how full it is, which is called the state of charge.',
  },
  {
    term: 'Estimated range',
    text: 'Roughly how far that energy could take the car. A car that uses more energy for every 100 km goes less far on the same charge.',
    formula:
      'Range in km = usable energy divided by the energy used per 100 km, multiplied by 100.',
  },
];

const SOURCES = [
  'A battery health report from a service centre.',
  'A battery test carried out by a qualified workshop.',
  'A report that came with the car from an earlier check. Look at its date, because capacity changes over time.',
];

const QUESTIONS = [
  'What is the measured battery capacity, in kWh?',
  'Who measured it, and how?',
  'On what date was it measured, and at what mileage?',
  'Can I see the report itself?',
  'What was the original capacity, and is it the same kind of figure (usable or total)?',
  'Has the battery, or any part of it, been repaired or replaced?',
  'Have any battery or charging warnings appeared?',
  'Is any battery warranty left, and does it pass to a new owner?',
  'May I have the car inspected by someone I choose before I pay?',
];

const PROVIDE: readonly Term[] = [
  { term: 'The measured capacity', text: 'The figure in kWh, and whether it is usable or total.' },
  {
    term: 'Its source',
    text: 'Who measured it and with what test. Show the report itself where possible.',
  },
  {
    term: 'Its date',
    text: 'When the measurement was taken, ideally with the mileage on that day.',
  },
];

const LIMITS: readonly Term[] = [
  {
    term: 'It is an estimate',
    text: 'Every result is calculated from figures a person typed in or uploaded. If a figure is wrong, the result is wrong.',
  },
  {
    term: 'Range varies',
    text: 'Temperature, speed, terrain, load, tyres, heating or cooling and driving style all change how far a car goes.',
  },
  {
    term: 'It is not a safety inspection or a certification',
    text: 'A capacity figure says nothing about faults, damage or fire risk. Have the car inspected by a qualified person.',
  },
  {
    term: 'The Advanced model is experimental',
    text: 'It is trained on synthetic data and is not validated on real vehicles.',
  },
];

/** Written help only: no data and no requests. */
export function GuidePage() {
  useDocumentTitle(
    'Guide',
    'What battery capacity, state of health and estimated range mean, what to ask a seller, and the limits of an estimate.',
  );

  return (
    <>
      <PageHeader
        title="Guide"
        eyebrow="Before you buy or sell"
        description="What the numbers mean, where they come from, and what they cannot tell you."
      />
      <PageContainer>
        <Section id="guide-numbers" title="What the numbers mean">
          <Terms items={NUMBERS} />
        </Section>

        <Section id="guide-sources" title="Where a measured capacity can come from">
          <ul className="list-disc space-y-2 pl-5 marker:text-accent-strong">
            {SOURCES.map((source) => (
              <li key={source}>{source}</li>
            ))}
          </ul>
          <p className="rounded-xl border border-accent bg-accent-soft p-4">
            The measured capacity is supplied by you. This tool does not measure the battery, and it
            does not verify the figure or where it came from.
          </p>
        </Section>

        <Section id="guide-questions" title="Questions a buyer can ask a seller">
          <ul className="space-y-3">
            {QUESTIONS.map((question) => (
              <li key={question} className="flex gap-3">
                <Icon className="mt-0.5 size-5 shrink-0 text-accent-strong">
                  <rect x="3" y="3" width="18" height="18" rx="5" />
                  <path d="m8 12 3 3 5-6" />
                </Icon>
                <span>{question}</span>
              </li>
            ))}
          </ul>
        </Section>

        <Section id="guide-provide" title="What a seller can provide">
          <p>Three things make the numbers much easier for a buyer to believe.</p>
          <Terms items={PROVIDE} />
        </Section>

        <Section id="guide-limits" title="Limits">
          <Terms items={LIMITS} />
        </Section>
      </PageContainer>
    </>
  );
}
