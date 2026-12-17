import { z } from 'zod';

import { optionalNumber, optionalText, optionalWarnings, parseSuccess } from '@/services/envelope';
import { httpClient } from '@/services/httpClient';
import type { QuickAssessmentPayload } from '@/types/requests';
import type { QuickAssessmentData } from '@/types/responses';

// TODO: placeholder, like QuickAssessmentData. Align with the backend's real response.
const dataSchema = z.object({
  method: optionalText,
  soh_percent: optionalNumber,
  original_capacity_kwh: optionalNumber,
  current_measured_capacity_kwh: optionalNumber,
  state_of_charge_percent: optionalNumber,
  capacity_loss_percent: optionalNumber,
  estimated_remaining_capacity_kwh: optionalNumber,
  usable_energy_kwh: optionalNumber,
  range_estimates_km: z
    .object({ city: optionalNumber, highway: optionalNumber, mixed: optionalNumber })
    .optional()
    .catch(undefined),
  warnings: optionalWarnings,
  limitations: z
    .array(z.unknown())
    .transform((items) => items.filter((item): item is string => typeof item === 'string'))
    .optional()
    .catch(undefined),
});

export const QUICK_TIMEOUT_MS = 30_000;

export async function submitQuickAssessment(payload: QuickAssessmentPayload, signal?: AbortSignal) {
  const response = await httpClient.post<unknown>('/api/v1/assessments/quick', payload, {
    timeout: QUICK_TIMEOUT_MS,
    ...(signal ? { signal } : {}),
  });
  return parseSuccess<QuickAssessmentData>(response.data, dataSchema);
}
