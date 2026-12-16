import type { ReactNode } from 'react';

import { Reveal } from '@/components/motion/Reveal';
import { Card } from '@/components/ui/Card';
import { Icon } from '@/components/ui/Icon';
import { STAGGER } from '@/styles/motion';

// pathLength="1" lets the hover animation draw every stroke at the same rate.
const cards: { title: string; text: string; icon: ReactNode }[] = [
  {
    title: 'Measurement first',
    text: 'The estimate starts from a capacity someone measured. It is never guessed from age, mileage or model.',
    icon: (
      <>
        <path pathLength="1" d="M4 16a8 8 0 0 1 16 0" />
        <path pathLength="1" d="m12 16 4-5" />
        <path pathLength="1" d="M3 20h18" />
      </>
    ),
  },
  {
    title: 'Plain limits',
    text: 'Every result comes with its assumptions and warnings, in words you can read without a manual.',
    icon: (
      <>
        <path pathLength="1" d="M6 3h9l4 4v14H6z" />
        <path pathLength="1" d="M9 11h7" />
        <path pathLength="1" d="M9 15h7" />
      </>
    ),
  },
  {
    title: 'Clear and private',
    text: 'Your result is shown on screen and is not saved in your browser. Enter your numbers, read the result, and start again whenever you like.',
    icon: (
      <>
        <rect pathLength="1" x="4" y="11" width="16" height="10" rx="2" />
        <path pathLength="1" d="M8 11V7a4 4 0 0 1 7.5-2" />
        <path pathLength="1" d="M12 15v2" />
      </>
    ),
  },
];

export function ValueCards() {
  return (
    <section aria-label="Why EV Insight" className="shell pb-16 sm:pb-24">
      <ul className="grid gap-5 md:grid-cols-3">
        {cards.map((card, index) => (
          <li key={card.title}>
            <Reveal className="h-full" delay={index * STAGGER.cards}>
              <Card lift className="h-full p-7">
                <div className="draw-on mb-8 text-accent-strong">
                  <Icon className="size-12">{card.icon}</Icon>
                </div>
                <h2 className="mb-3 text-2xl">{card.title}</h2>
                <p className="text-muted">{card.text}</p>
              </Card>
            </Reveal>
          </li>
        ))}
      </ul>
    </section>
  );
}
