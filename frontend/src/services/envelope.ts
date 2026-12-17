import { z } from 'zod';

import { UnexpectedResponseError } from '@/services/apiError';
import type { ApiWarning, ResponseMeta } from '@/types/responses';

/** Field readers for placeholder response types: a missing or mistyped field becomes absent. */
export const optionalNumber = z.number().optional().catch(undefined);
export const optionalText = z.string().optional().catch(undefined);

export const optionalWarnings = z
  .array(z.unknown())
  .transform((items) =>
    items.flatMap((item): ApiWarning[] => {
      if (typeof item === 'string') return [item];
      const parsed = z.object({ code: optionalText, message: optionalText }).safeParse(item);
      return parsed.success ? [withoutUndefined(parsed.data) as ApiWarning] : [];
    }),
  )
  .optional()
  .catch(undefined);

export function withoutUndefined(value: Record<string, unknown>): Record<string, unknown> {
  return Object.fromEntries(Object.entries(value).filter(([, entry]) => entry !== undefined));
}

const envelopeSchema = z.object({
  success: z.literal(true),
  data: z.record(z.string(), z.unknown()),
  meta: z
    .object({ request_id: optionalText, api_version: optionalText })
    .optional()
    .catch(undefined),
});

/** Checks the success envelope (PRD 7.2) and reads `data` with the endpoint's schema. */
export function parseSuccess<T>(
  body: unknown,
  data: z.ZodType<object>,
): { data: T; meta?: ResponseMeta } {
  const envelope = envelopeSchema.safeParse(body);
  if (!envelope.success) throw new UnexpectedResponseError();

  const meta = envelope.data.meta;
  const fields = data.parse(envelope.data.data) as Record<string, unknown>;
  return {
    data: withoutUndefined(fields) as T,
    ...(meta ? { meta: withoutUndefined(meta) as ResponseMeta } : {}),
  };
}
