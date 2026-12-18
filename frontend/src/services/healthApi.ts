import { z } from 'zod';

import { httpClient } from '@/services/httpClient';

const healthSchema = z.object({
  success: z.literal(true),
  data: z.object({ status: z.string().optional() }),
});

const readinessSchema = z.object({
  success: z.literal(true),
  data: z.object({
    quick_assessment: z.string().optional(),
    ml_analysis: z.string().optional(),
    ml_reason: z.string().nullish(),
  }),
});

/** Liveness only: says nothing about the ML model. */
export async function getHealth() {
  const response = await httpClient.get<unknown>('/health');
  return healthSchema.parse(response.data).data;
}

export async function getReadiness() {
  const response = await httpClient.get<unknown>('/health/ready');
  return readinessSchema.parse(response.data).data;
}
