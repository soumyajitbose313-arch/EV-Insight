import { createContext, useContext, useLayoutEffect } from 'react';

import type { AccentName, ResolvedMode, ThemeMode, ThemeSettings } from '@/lib/theme';

export interface ThemeContextValue {
  settings: ThemeSettings;
  resolvedMode: ResolvedMode;
  /** True on pages that show light or dark only (sign in, sign up). */
  lightDarkOnly: boolean;
  setLightDarkOnly: (value: boolean) => void;
  setMode: (mode: ThemeMode) => void;
  setAccent: (accent: AccentName) => void;
}

export const ThemeContext = createContext<ThemeContextValue | null>(null);

export function useTheme(): ThemeContextValue {
  const value = useContext(ThemeContext);
  if (!value) throw new Error('useTheme must be used inside ThemeProvider');
  return value;
}

/**
 * Attributes for anything laid over a photograph. Photographs are shaded dark,
 * so in the light theme their content uses the dark one; the accent stays.
 */
export function useOverlayTheme() {
  const { settings, resolvedMode } = useTheme();
  return {
    'data-theme': resolvedMode === 'light' ? 'dark' : resolvedMode,
    'data-accent': settings.accent,
  };
}

/** For pages that show light or dark only: carbon becomes dark while they are open. */
export function useLightDarkOnly() {
  const { setLightDarkOnly } = useTheme();
  useLayoutEffect(() => {
    setLightDarkOnly(true);
    return () => setLightDarkOnly(false);
  }, [setLightDarkOnly]);
}
