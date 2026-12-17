import { Reveal } from '@/components/motion/Reveal';

type SectionHeadingProps = { id: string; eyebrow: string; title: string; text?: string };

export function SectionHeading({ id, eyebrow, title, text }: SectionHeadingProps) {
  return (
    <Reveal className="mb-10 max-w-3xl space-y-4 sm:mb-14">
      <p className="eyebrow">{eyebrow}</p>
      <h2 id={id} className="text-title">
        {title}
      </h2>
      {text ? <p className="text-lg text-muted">{text}</p> : null}
    </Reveal>
  );
}
