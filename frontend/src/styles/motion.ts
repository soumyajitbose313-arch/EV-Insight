/** Shared motion constants, in seconds and pixels. See DESIGN.md. */
export const EASE = [0.22, 1, 0.36, 1] as const;

export const DURATION = {
  hover: 0.25,
  panel: 0.3,
  page: 0.5,
  reveal: 0.7,
  wipe: 0.6,
} as const;

export const STAGGER = { lines: 0.08, cards: 0.1, panels: 0.08 } as const;

/* ------------------------------------------------------------------------- */
/* HERO_INTRO_TIMING: the Home hero's opening animation. Tune it here.       */
/* All values are in seconds.                                                */
/* ------------------------------------------------------------------------- */
export const HERO_INTRO_TIMING = {
  /** The small line above the headline. */
  eyebrowFade: 0.7,
  /** Each headline line rising from its hidden strip, and the gap between lines. */
  lineDuration: 0.95,
  lineStagger: 0.125,
  /** "before you buy.": wait after the lines' stagger, gap between letters, each letter. */
  lettersDelay: 0.35,
  letterStagger: 0.04,
  letterDuration: 0.35,
  /** One loop of the gradient fill on "before you buy.". */
  gradientLoop: 12,
  /** Starts once the last letter has appeared. */
  underline: 1.1,
  /** The one-time glow, which also starts once the last letter has appeared. */
  glowPulse: 1.6,
  /** The paragraph, then each of the two buttons: fade in and rise. */
  copyDelay: 0.25,
  copyDuration: 0.7,
  copyStagger: 0.12,
  /** With reduced motion: the finished state fades in over this long. */
  reducedFade: 0.5,
} as const;

export const HERO_HEADLINE = {
  /** How far the headline rises and how much it fades while the page scrolls. */
  scrollRise: 40,
  scrollFade: 0.6,
} as const;

/** Dashboard content on a route change. */
export const DASHBOARD_ROUTE = { duration: 0.3, distance: 16 } as const;

export const DISTANCE = {
  reveal: 24,
  page: 12,
  /** How far a button leans toward the pointer. */
  magnet: 6,
  /** How far a card rises. */
  lift: 6,
  heroPointer: 12,
} as const;

export const CARD_TILT_DEGREES = 6;

export const SPRING = { stiffness: 220, damping: 22, mass: 0.6 } as const;
