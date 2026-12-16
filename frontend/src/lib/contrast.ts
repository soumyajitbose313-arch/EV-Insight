/** WCAG 2 relative luminance and contrast ratio for hex colours. */

function linear(channel: number): number {
  const value = channel / 255;
  return value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
}

function luminance(hex: string): number {
  const digits = /^#([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(hex.trim())?.[1];
  if (digits === undefined) throw new Error(`Not a hex colour: ${hex}`);

  const full = digits.length === 3 ? digits.replace(/./g, '$&$&') : digits;
  const [red = 0, green = 0, blue = 0] = [0, 2, 4].map((start) =>
    linear(parseInt(full.slice(start, start + 2), 16)),
  );

  return 0.2126 * red + 0.7152 * green + 0.0722 * blue;
}

/** From 1 (identical) to 21 (black on white). The order does not matter. */
export function contrastRatio(hexA: string, hexB: string): number {
  const [lighter = 0, darker = 0] = [luminance(hexA), luminance(hexB)].sort((a, b) => b - a);
  return (lighter + 0.05) / (darker + 0.05);
}

function channels(hex: string): [number, number, number] {
  const digits = /^#([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(hex.trim())?.[1];
  if (digits === undefined) throw new Error(`Not a hex colour: ${hex}`);
  const full = digits.length === 3 ? digits.replace(/./g, '$&$&') : digits;
  return [0, 2, 4].map((start) => parseInt(full.slice(start, start + 2), 16)) as [
    number,
    number,
    number,
  ];
}

/**
 * `color-mix(in srgb, top share, bottom)`: also what a layer with that opacity
 * gives over the bottom colour. `share` is from 0 to 1.
 */
export function mix(top: string, bottom: string, share: number): string {
  const a = channels(top);
  const b = channels(bottom);
  return `#${a
    .map((value, index) => Math.round(value * share + (b[index] ?? 0) * (1 - share)))
    .map((value) => value.toString(16).padStart(2, '0'))
    .join('')}`;
}
