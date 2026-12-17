import { Link } from 'react-router';

import { Reveal } from '@/components/motion/Reveal';
import { Card } from '@/components/ui/Card';
import { ArrowIcon } from '@/components/ui/Icon';
import { SectionHeading } from '@/features/home/SectionHeading';
import { STAGGER } from '@/styles/motion';

const entries = [
  {
    to: '/quick-assessment',
    tag: 'Primary',
    title: 'Quick Assessment',
    text: 'Simple arithmetic on a measured capacity. Gives SOH, usable energy and range for the energy use you enter.',
  },
  {
    to: '/advanced-analysis',
    tag: 'Experimental',
    title: 'Advanced Analysis',
    text: 'Upload pack measurements in a CSV for SOH predictions. The model was trained on synthetic pack records. Not validated on real EV batteries.',
  },
] as const;

export function EntryCards() {
  return (
    <section aria-labelledby="entries-title" className="section shell">
      <SectionHeading id="entries-title" eyebrow="Two methods" title="Choose how to start." />
      <ul className="grid gap-5 lg:grid-cols-2">
        {entries.map((entry, index) => (
          <li key={entry.to}>
            <Reveal className="h-full" delay={index * STAGGER.cards}>
              <Card lift className="h-full">
                <Link to={entry.to} className="card-fill h-full min-h-80 p-7 sm:p-10">
                  <span className="tag self-start">{entry.tag}</span>
                  <h3 className="mt-auto pt-12 text-3xl sm:text-5xl">{entry.title}</h3>
                  <p className="mt-4 max-w-lg text-lg">{entry.text}</p>
                  <span className="mt-6">
                    <ArrowIcon />
                  </span>
                </Link>
              </Card>
            </Reveal>
          </li>
        ))}
      </ul>
    </section>
  );
}
