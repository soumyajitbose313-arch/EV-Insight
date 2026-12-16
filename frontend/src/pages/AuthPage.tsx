import { AnimatePresence, motion } from 'motion/react';
import { useRef, useState, type CSSProperties, type KeyboardEvent } from 'react';
import { useSearchParams } from 'react-router';

import { Logo } from '@/components/brand/Logo';
import { ThemeControls } from '@/components/layout/ThemeSwitcher';
import { GlassCard } from '@/components/ui/GlassCard';
import { Picture } from '@/components/ui/Picture';
import { AuthForm } from '@/features/auth/AuthForm';
import type { AuthMode } from '@/features/auth/schemas';
import { AUTH_VARIANTS, variantFrom } from '@/features/auth/variants';
import { useDocumentTitle } from '@/hooks/useDocumentTitle';
import { usePrefersReducedMotion } from '@/hooks/useMediaQuery';
import { useLightDarkOnly, useTheme } from '@/hooks/useTheme';
import { DURATION, EASE } from '@/styles/motion';

const LIGHT_DARK = ['light', 'dark'] as const;

const meta: Record<AuthMode, { title: string; description: string }> = {
  'sign-in': {
    title: 'Sign in',
    description: 'Sign in to EV Insight as a buyer or seller. Accounts are not connected yet.',
  },
  'sign-up': {
    title: 'Sign up',
    description:
      'Create an EV Insight account as a buyer or seller. Accounts are not connected yet.',
  },
};

/**
 * Sign in and sign up. Light and dark only: a saved carbon theme shows as dark here.
 * Interface only; see features/auth/authAdapter.ts.
 */
export function AuthPage({ mode }: { mode: AuthMode }) {
  useLightDarkOnly();
  useDocumentTitle(meta[mode].title, meta[mode].description);
  const { settings, resolvedMode, setMode, setAccent } = useTheme();
  const reduced = usePrefersReducedMotion();
  const [params, setParams] = useSearchParams();
  const tabsRef = useRef<HTMLDivElement>(null);
  const [direction, setDirection] = useState(1);

  const current = variantFrom(params.get('for'));
  const index = AUTH_VARIANTS.indexOf(current);

  const select = (next: number) => {
    const variant = AUTH_VARIANTS[next];
    if (!variant || next === index) return;
    setDirection(next > index ? 1 : -1);
    // Keeps the rest of the query, such as ?next=.
    setParams(
      (previous) => {
        const query = new URLSearchParams(previous);
        query.set('for', variant.id);
        return query;
      },
      { replace: true, preventScrollReset: true },
    );
    tabsRef.current?.querySelectorAll('button')[next]?.focus({ preventScroll: true });
  };

  const onKeyDown = (event: KeyboardEvent) => {
    const last = AUTH_VARIANTS.length - 1;
    const next = {
      ArrowRight: index === last ? 0 : index + 1,
      ArrowLeft: index === 0 ? last : index - 1,
      Home: 0,
      End: last,
    }[event.key];
    if (next === undefined) return;
    event.preventDefault();
    select(next);
  };

  const slide = { duration: DURATION.panel, ease: EASE };

  return (
    <div className="relative isolate flex min-h-svh flex-col overflow-x-clip bg-bg text-text">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-50 focus:rounded-lg focus:bg-surface-raised focus:p-3 focus:font-bold"
      >
        Skip to main content
      </a>

      {/* Picture, wiped across on a variant change, under a shade of the page colour. */}
      <div aria-hidden="true" className="absolute inset-0 -z-10 overflow-hidden">
        <AnimatePresence initial={false}>
          <motion.div
            key={current.id}
            className="absolute inset-0"
            initial={
              reduced
                ? { opacity: 0 }
                : { clipPath: direction > 0 ? 'inset(0 0 0 100%)' : 'inset(0 100% 0 0)' }
            }
            animate={reduced ? { opacity: 1 } : { clipPath: 'inset(0 0 0 0%)' }}
            exit={{ opacity: 0.99, zIndex: -1 }}
            transition={slide}
          >
            <Picture name={current.picture} sizes="100vw" priority />
          </motion.div>
        </AnimatePresence>
        <div className="absolute inset-0 bg-[color-mix(in_srgb,var(--bg)_var(--auth-scrim),transparent)]" />
      </div>

      {/* Backed by the page colour, so the accent wordmark keeps its contrast over the picture. */}
      <div className="bg-[color-mix(in_srgb,var(--bg)_var(--auth-bar),transparent)] backdrop-blur-md">
        <header className="shell flex flex-wrap items-center justify-between gap-x-6 gap-y-2 pt-[max(0.75rem,env(safe-area-inset-top))] pb-3">
          <Logo size="sm" />
          <ThemeControls
            className="flex flex-wrap items-center gap-x-3 gap-y-1"
            modes={LIGHT_DARK}
            settings={settings}
            resolvedMode={resolvedMode}
            onModeChange={setMode}
            onAccentChange={setAccent}
          />
        </header>
      </div>

      <main
        id="main-content"
        tabIndex={-1}
        className="shell grid flex-1 items-center gap-8 pt-4 pb-[max(2.5rem,env(safe-area-inset-bottom))] lg:grid-cols-[minmax(0,1fr)_minmax(0,32rem)] lg:gap-16"
      >
        <motion.div
          key={current.id}
          className="max-w-xl space-y-4"
          initial={{ opacity: 0, x: reduced ? 0 : direction * 32 }}
          animate={{ opacity: 1, x: 0 }}
          transition={slide}
        >
          {/* Text over the picture uses --text only: it keeps 4.5:1 on the shade. */}
          <p className="eyebrow inline-block rounded-full bg-bg px-3 py-1">
            {current.label} · {meta[mode].title}
          </p>
          <h1 className="text-title">{current.headline[mode]}</h1>
          <p className="text-lg">{current.text}</p>
        </motion.div>

        <GlassCard
          strong
          className="p-5 sm:p-8"
          style={{ '--glass-variant-tint': current.tint } as CSSProperties}
        >
          <div
            ref={tabsRef}
            role="tablist"
            aria-label="I am a"
            className="mb-6 grid grid-cols-2 rounded-full border border-border bg-surface p-1"
          >
            {AUTH_VARIANTS.map((variant, position) => {
              const selected = position === index;
              return (
                <button
                  key={variant.id}
                  type="button"
                  role="tab"
                  id={`auth-tab-${variant.id}`}
                  aria-selected={selected}
                  aria-controls="auth-panel"
                  tabIndex={selected ? 0 : -1}
                  className={`relative isolate min-h-11 rounded-full px-2 font-bold transition-colors ${selected ? 'text-accent-contrast' : 'text-muted hover:text-text'}`}
                  onClick={() => select(position)}
                  onKeyDown={onKeyDown}
                >
                  {selected ? (
                    <motion.span
                      layoutId="auth-highlight"
                      aria-hidden="true"
                      className="absolute inset-0 -z-10 rounded-full bg-accent"
                      transition={slide}
                    />
                  ) : null}
                  {variant.label}
                </button>
              );
            })}
          </div>

          <div
            role="tabpanel"
            id="auth-panel"
            aria-labelledby={`auth-tab-${current.id}`}
            className="overflow-hidden"
          >
            <motion.div
              key={`${mode}-${current.id}`}
              initial={{ opacity: 0, x: reduced ? 0 : direction * 40 }}
              animate={{ opacity: 1, x: 0 }}
              transition={slide}
            >
              <h2 className="mb-5 text-2xl">
                {mode === 'sign-in' ? 'Sign in' : 'Create an account'}
              </h2>
              <AuthForm key={`${mode}-${current.id}`} variant={current.id} mode={mode} />
            </motion.div>
          </div>
        </GlassCard>
      </main>
    </div>
  );
}

export function SignInPage() {
  return <AuthPage mode="sign-in" />;
}

export function SignUpPage() {
  return <AuthPage mode="sign-up" />;
}
