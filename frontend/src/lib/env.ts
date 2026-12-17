import { z } from 'zod';

/** A variable left blank, as in `.env.example`, counts as not set. */
const blankAsUnset = (value: unknown) =>
  typeof value === 'string' && value.trim() === '' ? undefined : value;

const flag = (defaultValue: 'true' | 'false') =>
  z
    .preprocess(blankAsUnset, z.enum(['true', 'false']).default(defaultValue))
    .transform((value) => value === 'true');

const envSchema = z.object({
  // No default: the backend address comes only from the build environment.
  // When it is missing, API checks report "status unknown" without a request.
  VITE_API_BASE_URL: z.preprocess(
    blankAsUnset,
    z.union([z.literal('same-origin'), z.url({ protocol: /^https?$/ })]).optional(),
  ),
  VITE_ENABLE_HEALTH_TONE: flag('false'),
  VITE_ENABLE_3D: flag('true'),
});

export type Env = z.infer<typeof envSchema>;

export function parseEnv(source: Record<string, unknown>): Env {
  const result = envSchema.safeParse(source);

  if (!result.success) {
    // Name the variables only; never echo their values.
    const names = [...new Set(result.error.issues.map((issue) => issue.path.join('.')))];
    throw new Error(`Invalid environment variables: ${names.join(', ')}`);
  }

  return result.data;
}

export const env: Env = parseEnv(import.meta.env);
