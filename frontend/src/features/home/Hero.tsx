import { motion, useScroll, useSpring, useTransform } from 'motion/react';
import { useRef, useState, type PointerEvent } from 'react';

import { ArrowIcon, Icon } from '@/components/ui/Icon';
import { ButtonLink } from '@/components/ui/Button';
import { Picture } from '@/components/ui/Picture';
import { usePrefersReducedMotion } from '@/hooks/useMediaQuery';
import { useOverlayTheme } from '@/hooks/useTheme';
import { HeroHeadline } from '@/features/home/HeroHeadline';
import { DISTANCE, EASE, HERO_INTRO_TIMING as TIMING } from '@/styles/motion';

const slides = [
  { name: 'hero-1', position: 'object-[60%_40%]' },
  { name: 'hero-2', position: 'object-[50%_55%]' },
  { name: 'hero-3', position: 'object-[70%_28%]' },
] as const;

type HeroProps = {
  /** The visitor stopped moving pictures and text with the button below. */
  stopped: boolean;
  onStoppedChange: (stopped: boolean) => void;
};

export function Hero({ stopped, onStoppedChange }: HeroProps) {
  const ref = useRef<HTMLElement>(null);
  const overlayTheme = useOverlayTheme();
  const reduced = usePrefersReducedMotion();
  const [active, setActive] = useState(0);
  const [held, setHeld] = useState(false);
  const paused = stopped || held;
  // The paragraph is 0, the two buttons are 1 and 2.
  const rise = (order: number) => ({
    initial: { opacity: 0, y: reduced ? 0 : DISTANCE.reveal },
    animate: { opacity: 1, y: 0 },
    transition: reduced
      ? { duration: TIMING.reducedFade, ease: EASE }
      : {
          duration: TIMING.copyDuration,
          ease: EASE,
          delay: TIMING.copyDelay + order * TIMING.copyStagger,
        },
  });

  const { scrollYProgress } = useScroll({ target: ref, offset: ['start start', 'end start'] });
  const parallax = useTransform(scrollYProgress, [0, 1], ['0%', reduced ? '0%' : '8%']);
  const x = useSpring(0, { stiffness: 60, damping: 20 });
  const y = useSpring(0, { stiffness: 60, damping: 20 });

  const shift = (event: PointerEvent<HTMLElement>) => {
    if (reduced || event.pointerType !== 'mouse') return;
    x.set((event.clientX / window.innerWidth - 0.5) * 2 * DISTANCE.heroPointer);
    y.set((event.clientY / window.innerHeight - 0.5) * 2 * DISTANCE.heroPointer);
  };

  // Pauses while the visitor is on the text and buttons, not anywhere on the
  // screen: the hero fills it, so the pictures would otherwise never change.
  const hold = {
    onPointerEnter: () => setHeld(true),
    onPointerLeave: () => setHeld(false),
    onFocus: () => setHeld(true),
    onBlur: () => setHeld(false),
  };

  return (
    <section
      ref={ref}
      aria-labelledby="hero-title"
      {...overlayTheme}
      className="relative isolate -mt-(--header-height) hero-height flex flex-col justify-end overflow-hidden bg-bg pt-(--header-height) text-text"
      onPointerMove={shift}
    >
      {/* The 3D pack will replace this block and keep the pictures as its fallback. */}
      <motion.div className="absolute inset-0 -z-10" style={{ y: parallax }}>
        <motion.div className="absolute -inset-3" style={{ x, y }}>
          {slides.map((slide, index) => (
            <div
              key={slide.name}
              className="hero-slide absolute inset-0"
              data-active={index === active}
              aria-hidden={index !== active}
            >
              <Picture
                name={slide.name}
                sizes="100vw"
                className={slide.position}
                priority={index === 0}
              />
            </div>
          ))}
        </motion.div>
      </motion.div>
      <div aria-hidden="true" className="hero-shade absolute inset-0 -z-10" />
      <div aria-hidden="true" className="texture hero-texture absolute! inset-0 -z-10" />

      <div className="shell pt-10 pb-8">
        <div className="w-fit max-w-full" {...hold}>
          <motion.p
            className="eyebrow mb-5"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: reduced ? TIMING.reducedFade : TIMING.eyebrowFade, ease: EASE }}
          >
            Battery health and range estimator
          </motion.p>
          <HeroHeadline scrollProgress={scrollYProgress} />
          <motion.p className="mt-6 max-w-xl text-lg" {...rise(0)}>
            Enter a measured capacity and get a clear, capacity-based estimate of battery health and
            range.
          </motion.p>
          <div className="mt-8 flex flex-wrap gap-4">
            <motion.div className="flex" {...rise(1)}>
              <ButtonLink to="/quick-assessment">
                Start Quick Assessment <ArrowIcon />
              </ButtonLink>
            </motion.div>
            <motion.div className="flex" {...rise(2)}>
              <ButtonLink to="/advanced-analysis" variant="outline">
                Advanced analysis <span className="tag">Experimental</span>
              </ButtonLink>
            </motion.div>
          </div>
        </div>

        <div className="mt-10 flex items-center justify-between gap-4">
          <a
            href="#who-is-it-for"
            className="flex h-11 items-center gap-3 rounded-full pr-3 text-sm font-bold"
          >
            <span aria-hidden="true" className="h-9 w-px overflow-hidden bg-text/30">
              <span className="scroll-cue block h-full bg-accent-strong" />
            </span>
            Scroll
          </a>

          <div className="flex items-center" {...hold}>
            <div role="group" aria-label="Hero pictures" className="flex">
              {slides.map((slide, index) => (
                <button
                  key={slide.name}
                  type="button"
                  className="flex h-11 min-w-11 items-center justify-center px-1.5"
                  aria-label={`Show picture ${index + 1} of ${slides.length}`}
                  aria-current={index === active}
                  onClick={() => setActive(index)}
                >
                  <span
                    className={`block h-1.5 overflow-hidden rounded-full bg-text/40 ${index === active ? 'w-10' : 'w-1.5'}`}
                  >
                    {index === active ? (
                      <span
                        className="hero-progress block h-full rounded-full bg-accent-strong"
                        data-paused={paused}
                        onAnimationEnd={() => setActive((index + 1) % slides.length)}
                      />
                    ) : null}
                  </span>
                </button>
              ))}
            </div>
            <button
              type="button"
              className="flex size-11 items-center justify-center rounded-full border border-transparent transition-colors hover:border-accent"
              aria-label={stopped ? 'Play moving content' : 'Pause moving content'}
              onClick={() => onStoppedChange(!stopped)}
            >
              <Icon>{stopped ? <path d="M8 5v14l11-7Z" /> : <path d="M9 5v14M15 5v14" />}</Icon>
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}
