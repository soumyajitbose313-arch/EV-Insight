import { useEffect, useId, useRef, useState, type ReactNode } from 'react';

import { Icon } from '@/components/ui/Icon';
import { useTheme } from '@/hooks/useTheme';
import {
  ACCENT_NAMES,
  THEME_MODES,
  type AccentName,
  type ResolvedMode,
  type ThemeMode,
  type ThemeSettings,
} from '@/lib/theme';

const modes: Record<ThemeMode, { label: string; icon: ReactNode }> = {
  system: {
    label: 'System',
    icon: (
      <Icon>
        <rect x="3" y="4" width="18" height="12" rx="2" />
        <path d="M8 20h8M12 16v4" />
      </Icon>
    ),
  },
  light: {
    label: 'Light',
    icon: (
      <Icon>
        <circle cx="12" cy="12" r="4" />
        <path d="M12 2v2M12 20v2M2 12h2M20 12h2M5 5l1.5 1.5M17.5 17.5 19 19M19 5l-1.5 1.5M6.5 17.5 5 19" />
      </Icon>
    ),
  },
  dark: {
    label: 'Dark',
    icon: (
      <Icon>
        <path d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5Z" />
      </Icon>
    ),
  },
  carbon: {
    label: 'Carbon',
    icon: (
      <Icon>
        <path d="m12 3 8 4.5v9L12 21l-8-4.5v-9ZM4 7.5l16 9M20 7.5l-16 9M12 3v18" />
      </Icon>
    ),
  },
};

const focusRing =
  'peer-focus-visible:outline-2 peer-focus-visible:outline-offset-4 peer-focus-visible:outline-accent-strong';

type ThemeControlsProps = {
  settings: ThemeSettings;
  resolvedMode: ResolvedMode;
  onModeChange: (mode: ThemeMode) => void;
  onAccentChange: (accent: AccentName) => void;
  /** The modes offered. Sign in and sign up offer light and dark only. */
  modes?: readonly ThemeMode[];
  className?: string;
};

/** The two choices without the theme state, so /design can show every combination. */
export function ThemeControls({
  settings,
  resolvedMode,
  onModeChange,
  onAccentChange,
  modes: offered = THEME_MODES,
  className = 'w-full max-w-sm space-y-4',
}: ThemeControlsProps) {
  const id = useId();
  // On a light/dark-only page the saved mode may be carbon or system: show what is in use.
  const checkedMode = offered.includes(settings.mode) ? settings.mode : resolvedMode;

  return (
    <div className={className}>
      <div
        role="radiogroup"
        aria-label="Theme mode"
        className="flex gap-1 rounded-xl border border-border p-1"
      >
        {offered.map((mode) => (
          <label key={mode} className="relative flex-1">
            <input
              type="radio"
              className="peer sr-only"
              name={`${id}-mode`}
              value={mode}
              checked={checkedMode === mode}
              onChange={() => onModeChange(mode)}
            />
            <span
              className={`flex cursor-pointer flex-col items-center gap-1 rounded-lg border border-transparent px-1 py-2 text-xs font-bold peer-checked:bg-accent peer-checked:text-accent-contrast hover:border-accent ${focusRing}`}
            >
              {modes[mode].icon}
              {modes[mode].label}
            </span>
          </label>
        ))}
      </div>

      <div
        role="radiogroup"
        aria-label="Accent colour"
        className="flex flex-wrap justify-between gap-y-1"
      >
        {ACCENT_NAMES.map((accent) => (
          // The whole 44 px square is the touch target; the swatch inside is 32 px.
          <label
            key={accent}
            className="relative flex size-11 items-center justify-center"
            title={`Accent: ${accent}`}
          >
            <input
              type="radio"
              className="peer sr-only"
              name={`${id}-accent`}
              value={accent}
              checked={settings.accent === accent}
              onChange={() => onAccentChange(accent)}
            />
            <span className="sr-only">Accent: {accent}</span>
            {/* Carries its own data attributes, so bg-accent is this swatch's colour. */}
            <span
              data-theme={resolvedMode}
              data-accent={accent}
              className={`flex size-8 cursor-pointer items-center justify-center rounded-full bg-accent text-accent-contrast peer-checked:ring-2 peer-checked:ring-text peer-checked:ring-offset-2 peer-checked:ring-offset-surface ${focusRing}`}
            >
              {settings.accent === accent ? (
                <Icon className="size-4">
                  <path d="m5 12 5 5 9-10" />
                </Icon>
              ) : null}
            </span>
          </label>
        ))}
      </div>
    </div>
  );
}

export function ThemeSwitcher() {
  const { settings, resolvedMode, setMode, setAccent } = useTheme();
  const id = useId();
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return;
      setOpen(false);
      buttonRef.current?.focus();
    };
    const closeIfOutside = (event: Event) => {
      if (event.target instanceof Node && !rootRef.current?.contains(event.target)) setOpen(false);
    };

    document.addEventListener('keydown', onKeyDown);
    document.addEventListener('pointerdown', closeIfOutside);
    document.addEventListener('focusin', closeIfOutside);
    return () => {
      document.removeEventListener('keydown', onKeyDown);
      document.removeEventListener('pointerdown', closeIfOutside);
      document.removeEventListener('focusin', closeIfOutside);
    };
  }, [open]);

  return (
    // On phones the panel is placed against the header, so it can use the full width.
    <div ref={rootRef} className="sm:relative">
      <button
        ref={buttonRef}
        type="button"
        className="flex h-11 min-w-11 items-center justify-center gap-2 rounded-full border border-transparent px-3 text-sm font-bold transition-colors hover:border-accent"
        aria-expanded={open}
        aria-controls={`${id}-panel`}
        onClick={() => setOpen((value) => !value)}
      >
        {modes[settings.mode].icon}
        <span className="sr-only sm:not-sr-only">Theme</span>
        <span aria-hidden="true" className="size-2.5 rounded-full bg-accent" />
      </button>

      <div
        id={`${id}-panel`}
        className={`${open ? 'block' : 'hidden'} absolute top-full right-4 left-4 z-20 mt-2 rounded-2xl border border-border bg-surface-raised p-3 text-text shadow-2xl sm:right-0 sm:left-auto sm:w-84`}
      >
        <ThemeControls
          settings={settings}
          resolvedMode={resolvedMode}
          onModeChange={setMode}
          onAccentChange={setAccent}
        />
      </div>
    </div>
  );
}
