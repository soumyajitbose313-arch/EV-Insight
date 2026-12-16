import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

import { act, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { ThemeProvider } from '@/app/ThemeProvider';
import { ThemeSwitcher } from '@/components/layout/ThemeSwitcher';
import {
  isLightDarkOnlyPath,
  loadThemeSettings,
  resolveMode,
  THEME_COLORS,
  THEME_STORAGE_KEY,
} from '@/lib/theme';
import { stubSystemScheme } from '@/test/matchMedia';

const root = document.documentElement;
const stored = () => window.localStorage.getItem(THEME_STORAGE_KEY);
const store = (value: string) => window.localStorage.setItem(THEME_STORAGE_KEY, value);
const radio = (name: string) => screen.getByRole('radio', { name });

function renderSwitcher() {
  return render(
    <ThemeProvider>
      <ThemeSwitcher />
    </ThemeProvider>,
  );
}

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
  window.localStorage.clear();
  delete root.dataset.theme;
  delete root.dataset.accent;
});

describe('theme settings', () => {
  it('starts carbon and blue on a first visit, whatever the system uses', () => {
    stubSystemScheme(false);
    renderSwitcher();

    expect(root.dataset.theme).toBe('carbon');
    expect(root.dataset.accent).toBe('blue');
    expect(radio('Carbon')).toBeChecked();
    expect(radio('Accent: blue')).toBeChecked();
    expect(stored()).toBeNull();
  });

  it('offers six accents and no green', () => {
    renderSwitcher();

    const accents = screen.getByRole('radiogroup', { name: 'Accent colour' });
    expect(accents.querySelectorAll('input')).toHaveLength(6);
    expect(screen.queryByRole('radio', { name: /green/i })).not.toBeInTheDocument();
  });

  it('applies a choice and saves only the two settings', async () => {
    const user = userEvent.setup();
    renderSwitcher();

    await user.click(radio('Light'));
    await user.click(radio('Accent: violet'));

    expect(root.dataset.theme).toBe('light');
    expect(root.dataset.accent).toBe('violet');
    expect(JSON.parse(stored() ?? '')).toEqual({ mode: 'light', accent: 'violet' });
  });

  it('restores what was saved', () => {
    store(JSON.stringify({ mode: 'light', accent: 'orange' }));
    renderSwitcher();

    expect(root.dataset.theme).toBe('light');
    expect(radio('Accent: orange')).toBeChecked();
  });

  it.each([
    ['not json', { mode: 'carbon', accent: 'blue' }],
    ['null', { mode: 'carbon', accent: 'blue' }],
    ['{"mode":"light","accent":"green"}', { mode: 'light', accent: 'blue' }],
    ['{"mode":"neon","accent":"red"}', { mode: 'carbon', accent: 'red' }],
  ])('falls back safely when storage holds %s', (value, expected) => {
    store(value);

    expect(loadThemeSettings()).toEqual(expected);
  });

  it('still works when storage is blocked', async () => {
    const blocked = () => {
      throw new Error('blocked');
    };
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(blocked);
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(blocked);
    const user = userEvent.setup();
    renderSwitcher();

    await user.click(radio('Light'));

    expect(root.dataset.theme).toBe('light');
  });

  it('follows the system live in System mode, and not otherwise', async () => {
    const setSystemDark = stubSystemScheme(true);
    const user = userEvent.setup();
    renderSwitcher();

    await user.click(radio('System'));
    expect(root.dataset.theme).toBe('dark');

    act(() => setSystemDark(false));
    expect(root.dataset.theme).toBe('light');

    await user.click(radio('Dark'));
    act(() => setSystemDark(true));
    act(() => setSystemDark(false));
    expect(root.dataset.theme).toBe('dark');
  });

  it('marks the page as switching only for the length of the fade', () => {
    root.dataset.theme = 'carbon';
    root.dataset.accent = 'blue';
    renderSwitcher();
    expect(root.dataset.themeSwitching).toBeUndefined();

    vi.useFakeTimers();
    act(() => radio('Light').click());
    expect(root.dataset.themeSwitching).toBe('');

    act(() => {
      vi.advanceTimersByTime(200);
    });
    expect(root.dataset.themeSwitching).toBeUndefined();
  });
});

describe('theme switcher keyboard use', () => {
  it('moves through the accents with the arrow keys', async () => {
    const user = userEvent.setup();
    renderSwitcher();

    radio('Accent: blue').focus();
    await user.keyboard('{ArrowRight}');
    expect(radio('Accent: cyan')).toBeChecked();
    expect(radio('Accent: cyan')).toHaveFocus();

    await user.keyboard('{ArrowLeft}');
    expect(radio('Accent: blue')).toBeChecked();
  });

  it('opens the popover and closes it with Escape', async () => {
    const user = userEvent.setup();
    renderSwitcher();
    const button = screen.getByRole('button', { name: 'Theme' });
    expect(button).toHaveAttribute('aria-expanded', 'false');

    await user.click(button);
    expect(button).toHaveAttribute('aria-expanded', 'true');

    await user.keyboard('{Escape}');
    expect(button).toHaveAttribute('aria-expanded', 'false');
    expect(button).toHaveFocus();
  });
});

describe('the script in index.html', () => {
  const script = /<script>([\s\S]*?)<\/script>/.exec(
    readFileSync(resolve('index.html'), 'utf8'),
  )?.[1];

  const cases = [
    null,
    'not json',
    '{"mode":"light","accent":"red"}',
    '{"mode":"system","accent":"cyan"}',
    '{"mode":"carbon","accent":"orange"}',
    '{"mode":"dark","accent":"violet"}',
    '{"mode":"light","accent":"green"}',
    '{"mode":"neon","accent":"yellow"}',
  ];

  const paths = ['/', '/dashboard', '/sign-in', '/sign-up', '/sign-in-help'];

  it.each(
    cases.flatMap((value) =>
      paths.flatMap((path) => [true, false].map((dark) => [value, path, dark] as const)),
    ),
  )('agrees with the app for %s on %s (system dark: %s)', (value, path, systemDark) => {
    stubSystemScheme(systemDark);
    if (value !== null) store(value);
    window.history.replaceState(null, '', path);

    new Function(script ?? 'throw new Error("script not found")')();

    const settings = loadThemeSettings();
    expect(root.dataset.theme).toBe(
      resolveMode(settings.mode, systemDark, isLightDarkOnlyPath(path)),
    );
    expect(root.dataset.accent).toBe(settings.accent);
    window.history.replaceState(null, '', '/');
  });

  it('never shows carbon on sign in or sign up', () => {
    store('{"mode":"carbon","accent":"blue"}');
    window.history.replaceState(null, '', '/sign-up');
    new Function(script ?? '')();
    expect(root.dataset.theme).toBe('dark');
    window.history.replaceState(null, '', '/');
  });

  it('uses the page backgrounds from tokens.css for the theme-color', () => {
    const css = readFileSync(resolve('src/styles/tokens.css'), 'utf8');
    (Object.keys(THEME_COLORS) as (keyof typeof THEME_COLORS)[]).forEach((mode) => {
      const block = new RegExp(`\\[data-theme='${mode}'\\] \\{([^}]*)\\}`).exec(css)?.[1];
      expect(block).toContain(`--bg: ${THEME_COLORS[mode]};`);
      expect(script).toContain(`${mode}: '${THEME_COLORS[mode]}'`);
    });
  });
});
