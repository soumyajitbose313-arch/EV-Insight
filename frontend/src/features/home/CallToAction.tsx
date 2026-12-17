import { ButtonLink } from '@/components/ui/Button';
import { ArrowIcon } from '@/components/ui/Icon';

export function CallToAction() {
  return (
    <section aria-labelledby="cta-title" className="bg-accent text-accent-contrast">
      <div className="shell flex flex-wrap items-center justify-between gap-8 py-16 sm:py-24">
        <h2 id="cta-title" className="max-w-2xl text-title">
          Ready to check a battery?
        </h2>
        <div className="flex flex-wrap items-center gap-4">
          <ButtonLink
            to="/quick-assessment"
            variant="invert"
            className="focus-visible:outline-accent-contrast"
          >
            Start Quick Assessment <ArrowIcon />
          </ButtonLink>
          <ButtonLink
            to="/sign-up"
            variant="outline-invert"
            className="focus-visible:outline-accent-contrast"
          >
            Sign up
          </ButtonLink>
        </div>
      </div>
    </section>
  );
}
