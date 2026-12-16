import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

import { describe, expect, it } from 'vitest';

import { AUTH_VARIANTS } from '@/features/auth/variants';
import { contrastRatio, mix } from '@/lib/contrast';
import { ACCENT_NAMES, THEME_TRANSITION_MS } from '@/lib/theme';

const css = readFileSync(resolve('src/styles/tokens.css'), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');

/** The custom properties declared for one exact selector. */
function declarations(selector: string): Record<string, string> {
  const block = [...css.matchAll(/([^{}]+)\{([^{}]*)\}/g)].find((match) =>
    match[1]?.trim().split(/;\s*/).at(-1)?.split(/,\s*/).includes(selector),
  );
  if (!block) throw new Error(`No rule for ${selector}`);

  return Object.fromEntries(
    [...(block[2] ?? '').matchAll(/(--[\w-]+):\s*([^;]+);/g)].map((match) => [match[1], match[2]]),
  );
}

describe('contrastRatio', () => {
  it('matches the WCAG extremes in either order', () => {
    expect(contrastRatio('#000000', '#ffffff')).toBeCloseTo(21, 5);
    expect(contrastRatio('#fff', '#000')).toBeCloseTo(21, 5);
    expect(contrastRatio('#777777', '#777777')).toBe(1);
  });

  it('matches a known mid value', () => {
    expect(contrastRatio('#767676', '#ffffff')).toBeCloseTo(4.54, 2);
  });

  it('rejects anything that is not a hex colour', () => {
    expect(() => contrastRatio('blue', '#ffffff')).toThrow('Not a hex colour');
  });
});

const combinations = (['carbon', 'dark', 'light'] as const).flatMap((mode) =>
  ACCENT_NAMES.map((accent) => [mode, accent] as const),
);

describe.each(combinations)('%s theme with %s accent', (mode, accent) => {
  const tokens = {
    ...declarations(`[data-theme='${mode}']`),
    ...declarations(`[data-theme='${mode}'][data-accent='${accent}']`),
  };

  it.each([
    ['--text', '--bg', 4.5],
    ['--text', '--surface', 4.5],
    ['--accent-contrast', '--accent', 4.5],
    ['--accent', '--bg', 3],
    // Beyond the required pairs: other places where text or focus outlines appear.
    ['--text', '--surface-raised', 4.5],
    ['--text', '--accent-soft', 4.5],
    ['--text-muted', '--bg', 4.5],
    ['--text-muted', '--surface', 4.5],
    ['--text-muted', '--surface-raised', 4.5],
    ['--accent-contrast', '--accent-strong', 4.5],
    ['--accent-strong', '--bg', 4.5],
    ['--accent-strong', '--surface', 4.5],
    ['--accent-strong', '--surface-raised', 4.5],
  ] as const)('%s on %s is at least %s:1', (foreground, background, minimum) => {
    const a = tokens[foreground];
    const b = tokens[background];
    if (!a || !b) throw new Error(`Missing ${foreground} or ${background}`);

    expect(contrastRatio(a, b)).toBeGreaterThanOrEqual(minimum);
  });
});

const root = declarations(':root');
const share = (name: string) => {
  const value = root[name];
  if (!value?.endsWith('%')) throw new Error(`Missing ${name}`);
  return Number.parseFloat(value) / 100;
};

describe.each(combinations)('%s theme with %s accent: new surfaces', (mode, accent) => {
  const t: Record<string, string> = {
    ...declarations(`[data-theme='${mode}']`),
    ...declarations(`[data-theme='${mode}'][data-accent='${accent}']`),
  };
  const get = (name: string) => {
    const value = t[name];
    if (!value) throw new Error(`Missing ${name}`);
    return value;
  };
  const texts = ['--text', '--text-muted', '--accent-strong'];

  it.each(['good', 'moderate', 'low', 'check'])(
    'health %s keeps 4.5:1 where it is shown',
    (band) => {
      const colour = get(`--health-${band}`);
      for (const background of [
        '--bg',
        '--surface',
        '--panel',
        '--panel-raised',
        `--health-${band}-soft`,
      ]) {
        expect(contrastRatio(colour, get(background)), background).toBeGreaterThanOrEqual(4.5);
      }
      // As a border or gauge arc next to the panel colour.
      expect(contrastRatio(colour, get('--panel'))).toBeGreaterThanOrEqual(3);
    },
  );

  it('results panels keep 4.5:1 for text, muted text and accent text', () => {
    for (const background of ['--panel', '--panel-raised', '--results-bg']) {
      for (const text of texts) {
        expect(
          contrastRatio(get(text), get(background)),
          `${text} on ${background}`,
        ).toBeGreaterThanOrEqual(4.5);
      }
    }
  });

  it('results panels are lighter than the surface in the dark themes', () => {
    if (mode === 'light') return;
    expect(contrastRatio(get('--panel'), '#000000')).toBeGreaterThan(
      contrastRatio(get('--surface'), '#000000'),
    );
  });

  it('glass panels keep 4.5:1 at rest, tinted and under the spotlight', () => {
    const bg = get('--bg');
    const surface = get('--surface');
    const acc = get('--accent');
    const rest = mix(surface, bg, share('--glass-rest'));
    const active = mix(mix(acc, surface, share('--glass-tint')), bg, share('--glass-active'));
    const spot = mix(acc, active, share('--glass-spotlight'));
    for (const background of [rest, active, spot]) {
      for (const text of texts) {
        expect(
          contrastRatio(get(text), background),
          `${text} on ${background}`,
        ).toBeGreaterThanOrEqual(4.5);
      }
    }
  });
});

// Sign in and sign up are light or dark only. Text there sits over a picture,
// so check against the brightest and darkest pixel a picture can have.
describe.each(
  (['dark', 'light'] as const).flatMap((mode) =>
    ACCENT_NAMES.map((accent) => [mode, accent] as const),
  ),
)('%s theme with %s accent: sign in over a picture', (mode, accent) => {
  const t: Record<string, string> = {
    ...declarations(`[data-theme='${mode}']`),
    ...declarations(`[data-theme='${mode}'][data-accent='${accent}']`),
  };
  const get = (name: string) => t[name] ?? '';
  const photos = ['#ffffff', '#000000'];
  // The strongest variant tint. It replaces the hover tint on this card.
  const strongestTint = Math.max(
    ...AUTH_VARIANTS.map((variant) => Number.parseFloat(variant.tint) / 100),
  );

  it.each(photos)('the glass card keeps 4.5:1 over a %s pixel', (photo) => {
    const shaded = mix(get('--bg'), photo, share('--auth-scrim'));
    const cardRest = mix(
      mix(get('--accent'), get('--surface'), strongestTint),
      shaded,
      share('--auth-glass'),
    );
    const cardActive = mix(
      mix(get('--accent'), get('--surface'), strongestTint),
      shaded,
      share('--auth-glass-active'),
    );
    const spot = mix(get('--accent'), cardActive, share('--auth-spotlight'));
    for (const background of [cardRest, cardActive, spot]) {
      for (const text of ['--text', '--text-muted', '--accent-strong']) {
        expect(
          contrastRatio(get(text), background),
          `${text} on ${background}`,
        ).toBeGreaterThanOrEqual(4.5);
      }
    }
  });

  it.each(photos)('the headline text keeps 4.5:1 on the shade over a %s pixel', (photo) => {
    const shaded = mix(get('--bg'), photo, share('--auth-scrim'));
    expect(contrastRatio(get('--text'), shaded)).toBeGreaterThanOrEqual(4.5);
  });

  it.each(photos)('the top bar keeps 4.5:1 over a %s pixel', (photo) => {
    const bar = mix(get('--bg'), photo, share('--auth-bar'));
    for (const text of ['--text', '--accent-strong']) {
      expect(contrastRatio(get(text), bar), text).toBeGreaterThanOrEqual(4.5);
    }
  });
});

describe('carbon texture in the results area', () => {
  it('keeps 4.5:1 for text on its brightest pixel', async () => {
    // Loaded here: a native module, used by this one check only.
    const { default: sharp } = await import('sharp');
    const { channels } = await sharp(resolve('public/images/optimized/bg-carbon.jpg')).stats();
    const brightest = `#${channels
      .slice(0, 3)
      .map((channel) => channel.max.toString(16).padStart(2, '0'))
      .join('')}`;
    const opacity = Number.parseFloat(root['--results-texture'] ?? 'NaN');
    const carbon = declarations(`[data-theme='carbon']`);

    for (const accent of ACCENT_NAMES) {
      const tokens: Record<string, string> = {
        ...carbon,
        ...declarations(`[data-theme='carbon'][data-accent='${accent}']`),
      };
      const background = mix(brightest, tokens['--results-bg'] ?? '', opacity);
      for (const text of ['--text', '--text-muted', '--accent-strong']) {
        expect(
          contrastRatio(tokens[text] ?? '', background),
          `${accent} ${text}`,
        ).toBeGreaterThanOrEqual(4.5);
      }
    }
  });
});

it('uses the same transition time in CSS and code', () => {
  expect(declarations(':root')['--duration-theme']).toBe(`${THEME_TRANSITION_MS}ms`);
});
