import { useLayoutEffect, useMemo, useState, useSyncExternalStore, type ReactNode } from 'react';

import { ThemeContext, type ThemeContextValue } from '@/hooks/useTheme';
import {
  DARK_SCHEME_QUERY,
  isLightDarkOnlyPath,
  loadThemeSettings,
  resolveMode,
  saveThemeSettings,
  THEME_COLORS,
  THEME_TRANSITION_MS,
  type ThemeSettings,
} from '@/lib/theme';

const darkSchemeQuery = () =>
  typeof window.matchMedia === 'function' ? window.matchMedia(DARK_SCHEME_QUERY) : null;

function subscribeToSystemScheme(onChange: () => void) {
  const query = darkSchemeQuery();
  query?.addEventListener('change', onChange);
  return () => query?.removeEventListener('change', onChange);
}

const systemPrefersDarkNow = () => darkSchemeQuery()?.matches ?? true;

export function ThemeProvider({ children }: { children: ReactNode }) {
  const [settings, setSettings] = useState(loadThemeSettings);
  // Sign in and sign up show light or dark only. Read from the address first, as
  // the script in index.html does, so the first paint already matches.
  const [lightDarkOnly, setLightDarkOnly] = useState(() =>
    isLightDarkOnlyPath(window.location.pathname),
  );
  const systemPrefersDark = useSyncExternalStore(subscribeToSystemScheme, systemPrefersDarkNow);
  const resolvedMode = resolveMode(settings.mode, systemPrefersDark, lightDarkOnly);

  useLayoutEffect(() => {
    const root = document.documentElement;
    // The browser toolbar follows the page background.
    document
      .querySelector('meta[name="theme-color"]')
      ?.setAttribute('content', THEME_COLORS[resolvedMode]);
    // Already set by the script in index.html on first load: nothing to fade.
    if (root.dataset.theme === resolvedMode && root.dataset.accent === settings.accent) return;

    root.dataset.themeSwitching = '';
    root.dataset.theme = resolvedMode;
    root.dataset.accent = settings.accent;

    const done = () => delete root.dataset.themeSwitching;
    const timer = window.setTimeout(done, THEME_TRANSITION_MS);
    return () => {
      window.clearTimeout(timer);
      done();
    };
  }, [resolvedMode, settings.accent]);

  const value = useMemo<ThemeContextValue>(() => {
    const update = (next: ThemeSettings) => {
      setSettings(next);
      saveThemeSettings(next);
    };

    return {
      settings,
      resolvedMode,
      lightDarkOnly,
      setLightDarkOnly,
      setMode: (mode) => update({ ...settings, mode }),
      setAccent: (accent) => update({ ...settings, accent }),
    };
  }, [settings, resolvedMode, lightDarkOnly]);

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}
