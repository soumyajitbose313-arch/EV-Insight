/**
 * ============================================================================
 * TODO: TO BE AGREED WITH THE BACKEND TEAM.
 *
 * The request builder and the response type for Advanced Analysis are in this
 * file. The endpoint itself is in advancedAnalysisApi.ts. When the real shapes
 * are agreed, these are the places to change.
 * ============================================================================
 */
import { z } from 'zod';

import { toPayload, type QuickFormValues } from '@/features/quick-assessment/schemas';
import { optionalNumber, optionalText, optionalWarnings } from '@/services/envelope';
import type { QuickAssessmentPayload } from '@/types/requests';
import type { ApiWarning } from '@/types/responses';

/** The same nested body as Quick Assessment. */
export type AdvancedPredictionRequest = QuickAssessmentPayload;

/** Call it only with values the schema accepted. */
export function buildPredictionRequest(values: QuickFormValues): AdvancedPredictionRequest {
  return toPayload(values);
}

/** `data` of the success envelope. Every field may be absent. */
export type AdvancedPredictionData = {
  model_name?: string;
  model_version?: string;
  prediction_scope?: string;
  predicted_soh_percent?: number;
  warnings?: ApiWarning[];
};

/** Reads `data`. A missing or mistyped field becomes absent, never a zero. */
export const predictionDataSchema = z.object({
  model_name: optionalText,
  model_version: optionalText,
  prediction_scope: optionalText,
  predicted_soh_percent: optionalNumber,
  warnings: optionalWarnings,
});
