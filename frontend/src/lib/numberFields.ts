import { z } from 'zod';

/** A plain decimal number, or null. "NaN", "Infinity", "1e3" and "0x10" are all null. */
export function parseNumber(text: string): number | null {
  const trimmed = text.trim();
  if (!/^[+-]?(\d+(\.\d*)?|\.\d+)$/.test(trimmed)) return null;
  const value = Number(trimmed);
  return Number.isFinite(value) ? value : null;
}

type Rule = {
  /** Names the unit and the range. Shown when the value is blank or outside the rule. */
  message: string;
  ok: (value: number) => boolean;
};

/** A form of required number boxes. Values stay as typed text; they are only checked here. */
export function numberFormSchema<Name extends string>(rules: Record<Name, Rule>) {
  const names = Object.keys(rules) as Name[];
  const shape = Object.fromEntries(names.map((name) => [name, z.string()])) as Record<
    Name,
    z.ZodString
  >;

  return z.object(shape).superRefine((values, context) => {
    for (const name of names) {
      const value = parseNumber((values as Record<Name, string>)[name]);
      if (value === null || !rules[name].ok(value)) {
        context.addIssue({ code: 'custom', path: [name], message: rules[name].message });
      }
    }
  });
}

export const positive = (value: number) => value > 0;
export const between = (min: number, max: number) => (value: number) =>
  value >= min && value <= max;
