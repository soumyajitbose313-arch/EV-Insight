import { motion, useSpring, useTransform, type MotionValue } from 'motion/react';
import { Fragment, useEffect, useRef, useState } from 'react';

import { useMediaQuery, usePrefersReducedMotion } from '@/hooks/useMediaQuery';
import { EASE, HERO_HEADLINE, HERO_INTRO_TIMING as TIMING } from '@/styles/motion';

const LINES = ['Know your', 'EV battery'];
const FINALE = 'before you buy.';
export const HERO_SENTENCE = `${LINES.join(' ')} ${FINALE}`;

const lettersStart = LINES.length * TIMING.lineStagger + TIMING.lettersDelay;
const letterCount = FINALE.replace(/ /g, '').length;
const lettersEnd = lettersStart + (letterCount - 1) * TIMING.letterStagger + TIMING.letterDuration;
/** How far the glow may drift toward the pointer, in pixels. */
const GLOW_REACH = 120;

type HeroHeadlineProps = {
  /** Hero scroll progress, 0 at the top. */
  scrollProgress: MotionValue<number>;
};

/**
 * The Home headline. Lines rise out of hidden strips; "before you buy." then
 * appears letter by letter, fills with a drifting accent gradient, gets an
 * underline and a glow that pulses once and then follows a mouse pointer.
 * Screen readers get the sentence once, as plain text.
 */
export function HeroHeadline({ scrollProgress }: HeroHeadlineProps) {
  const reduced = usePrefersReducedMotion();
  const finePointer = useMediaQuery('(hover: hover) and (pointer: fine)');
  const finaleRef = useRef<HTMLSpanElement>(null);
  const [filled, setFilled] = useState(false);
  const showGradient = reduced || filled;

  const y = useTransform(scrollProgress, [0, 0.5], [0, reduced ? 0 : -HERO_HEADLINE.scrollRise]);
  const opacity = useTransform(
    scrollProgress,
    [0, 0.5],
    [1, reduced ? 1 : 1 - HERO_HEADLINE.scrollFade],
  );

  const glowX = useSpring(0, { stiffness: 80, damping: 20 });
  const glowY = useSpring(0, { stiffness: 80, damping: 20 });

  useEffect(() => {
    if (reduced) return;
    const timer = window.setTimeout(() => setFilled(true), lettersEnd * 1000);
    return () => window.clearTimeout(timer);
  }, [reduced]);

  // After the pulse, the glow leans toward a mouse pointer (desktop only).
  useEffect(() => {
    if (reduced || !finePointer || !filled) return;
    const follow = (event: PointerEvent) => {
      if (event.pointerType !== 'mouse') return;
      const box = finaleRef.current?.getBoundingClientRect();
      if (!box) return;
      const clamp = (value: number) => Math.max(-GLOW_REACH, Math.min(GLOW_REACH, value));
      glowX.set(clamp((event.clientX - (box.left + box.width / 2)) * 0.35));
      glowY.set(clamp((event.clientY - (box.top + box.height / 2)) * 0.35));
    };
    window.addEventListener('pointermove', follow, { passive: true });
    return () => window.removeEventListener('pointermove', follow);
  }, [reduced, finePointer, filled, glowX, glowY]);

  let letterIndex = 0;

  return (
    <motion.h1
      id="hero-title"
      className="text-hero font-extrabold tracking-[-0.04em]"
      style={{ y, opacity }}
      // Under reduced motion the finished headline fades in as a whole.
      {...(reduced
        ? {
            initial: { opacity: 0 },
            animate: { opacity: 1 },
            transition: { duration: TIMING.reducedFade },
          }
        : {})}
    >
      <span className="sr-only">{HERO_SENTENCE}</span>
      <span aria-hidden="true">
        {LINES.map((line, index) => (
          <Fragment key={line}>
            {/* The padding keeps descenders inside the line's mask. */}
            <span className="-mb-[0.18em] block overflow-hidden pb-[0.18em]">
              <motion.span
                className="block"
                initial={reduced ? false : { y: '105%', opacity: 0 }}
                animate={{ y: '0%', opacity: 1 }}
                transition={{
                  duration: TIMING.lineDuration,
                  ease: EASE,
                  delay: index * TIMING.lineStagger,
                }}
              >
                {line}
              </motion.span>
            </span>{' '}
          </Fragment>
        ))}

        <span ref={finaleRef} className="relative inline-block [font-kerning:none]">
          <motion.span
            aria-hidden="true"
            className="hero-glow"
            data-pulse={!reduced && filled}
            style={{ x: glowX, y: glowY, animationDuration: `${TIMING.glowPulse}s` }}
          />

          {/* Letters in the solid accent; the gradient copy fades in over them. */}
          <span
            className="transition-colors duration-700"
            style={{ color: showGradient ? 'transparent' : 'var(--accent-strong)' }}
          >
            {FINALE.split(' ').map((word, wordIndex) => (
              <Fragment key={wordIndex}>
                {wordIndex > 0 ? ' ' : null}
                <span className="inline-block whitespace-nowrap">
                  {[...word].map((letter, position) => {
                    const delay = lettersStart + letterIndex++ * TIMING.letterStagger;
                    return (
                      <motion.span
                        key={position}
                        className="inline-block"
                        initial={reduced ? false : { opacity: 0, y: '0.25em' }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ duration: TIMING.letterDuration, ease: EASE, delay }}
                      >
                        {letter}
                      </motion.span>
                    );
                  })}
                </span>
              </Fragment>
            ))}
          </span>

          <span
            className="hero-gradient-text absolute inset-0 transition-opacity duration-700"
            style={{ opacity: showGradient ? 1 : 0, animationDuration: `${TIMING.gradientLoop}s` }}
          >
            {FINALE}
          </span>

          <motion.span
            className="absolute inset-x-0 bottom-[0.02em] h-[0.06em] origin-left rounded-full bg-[linear-gradient(90deg,var(--accent-strong),var(--accent))]"
            initial={reduced ? false : { scaleX: 0 }}
            animate={{ scaleX: 1 }}
            transition={{ duration: TIMING.underline, ease: EASE, delay: lettersEnd }}
          />
        </span>
      </span>
    </motion.h1>
  );
}
