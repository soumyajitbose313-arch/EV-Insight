import { Reveal } from '@/components/motion/Reveal';
import { SectionHeading } from '@/features/home/SectionHeading';

const limits = [
  {
    title: 'Only as good as the measurement',
    text: 'SOH comes from the capacity you enter. A wrong figure or unit gives a wrong estimate.',
  },
  {
    title: 'Range varies',
    text: 'Temperature, speed, terrain and driving style all change it. Treat it as an estimate.',
  },
  {
    title: 'Not a safety inspection',
    text: 'Capacity says nothing about faults or safety. Have the car inspected as well.',
  },
  {
    title: 'An experimental model',
    text: 'Advanced Analysis learned from synthetic records. It does not diagnose a real EV battery.',
  },
] as const;

export function TrustSection() {
  return (
    <section aria-labelledby="trust-title" className="section shell">
      <SectionHeading
        id="trust-title"
        eyebrow="Trust and limitations"
        title="What this can and cannot tell you."
      />
      <Reveal>
        <dl className="grid gap-x-14 gap-y-8 md:grid-cols-2">
          {limits.map((limit) => (
            <div key={limit.title} className="border-t border-border pt-5">
              <dt className="mb-2 font-display text-xl font-semibold tracking-tight">
                {limit.title}
              </dt>
              <dd className="text-lg text-muted">{limit.text}</dd>
            </div>
          ))}
        </dl>
      </Reveal>
    </section>
  );
}
