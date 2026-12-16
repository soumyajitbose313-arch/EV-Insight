import { z } from 'zod';

export type ThemeMode = 'system' | 'light' | 'dark' | 'carbon';
export type AccentName = 'blue' | 'cyan' | 'violet' | 'yellow' | 'red' | 'orange';

export interface ThemeSettings {
  mode: ThemeMode;
  accent: AccentName;
}

export type ResolvedMode = Exclude<ThemeMode, 'system'>;

export const THEME_MODES = [
  'system',
  'light',
  'dark',
  'carbon',
] as const satisfies readonly ThemeMode[];

/** No green: it keeps a single meaning elsewhere in the app. */
export const ACCENT_NAMES = [
  'blue',
  'cyan',
  'violet',
  'yellow',
  'red',
  'orange',
] as const satisfies readonly AccentName[];

// The inline script in index.html repeats the key, names and defaults.
export const THEME_STORAGE_KEY = 'ev-insight.theme';
export const DEFAULT_THEME: ThemeSettings = { mode: 'carbon', accent: 'blue' };
export const DARK_SCHEME_QUERY = '(prefers-color-scheme: dark)';

/** Pages shown in light or dark only: carbon becomes dark there. */
export const LIGHT_DARK_ONLY_PATHS = ['/sign-in', '/sign-up'] as const;

export const isLightDarkOnlyPath = (pathname: string) =>
  LIGHT_DARK_ONLY_PATHS.some((path) => pathname === path || pathname.startsWith(`${path}/`));

/** Page background of each mode, for the theme-color meta tag. Matches --bg in tokens.css. */
export const THEME_COLORS: Record<ResolvedMode, string> = {
  carbon: '#050608',
  dark: '#070b14',
  light: '#f4f7fc',
};
/** Matches --duration-theme in styles/tokens.css. */
export const THEME_TRANSITION_MS = 200;

// Each field falls back on its own, so one bad value does not discard the other.
const themeSettingsSchema = z.object({
  mode: z.enum(THEME_MODES).catch(DEFAULT_THEME.mode),
  accent: z.enum(ACCENT_NAMES).catch(DEFAULT_THEME.accent),
});

export function loadThemeSettings(): ThemeSettings {
  try {
    const stored = window.localStorage.getItem(THEME_STORAGE_KEY);
    if (stored === null) return DEFAULT_THEME;

    const result = themeSettingsSchema.safeParse(JSON.parse(stored));
    return result.success ? result.data : DEFAULT_THEME;
  } catch {
    // Storage can be blocked, and the stored text may not be JSON.
    return DEFAULT_THEME;
  }
}

export function saveThemeSettings({ mode, accent }: ThemeSettings): void {
  try {
    window.localStorage.setItem(THEME_STORAGE_KEY, JSON.stringify({ mode, accent }));
  } catch {
    // The choice still applies for this visit.
  }
}

export function resolveMode(
  mode: ThemeMode,
  systemPrefersDark: boolean,
  lightDarkOnly = false,
): ResolvedMode {
  if (mode === 'carbon' && lightDarkOnly) return 'dark';
  if (mode !== 'system') return mode;
  return systemPrefersDark ? 'dark' : 'light';
}
