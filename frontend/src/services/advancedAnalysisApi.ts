import type { QuickFormValues } from '@/features/quick-assessment/schemas';
import {
  buildPredictionRequest,
  predictionDataSchema,
  type AdvancedPredictionData,
} from '@/services/advancedAnalysisContract';
import { parseSuccess } from '@/services/envelope';
import { httpClient } from '@/services/httpClient';

/** TODO: agree this endpoint with the backend team. */
export const ADVANCED_ENDPOINT = '/api/v1/ml/predict';

/** Longer than Quick Assessment: the model may need to wake up first. */
export const PREDICTION_TIMEOUT_MS = 60_000;

export async function requestPrediction(values: QuickFormValues, signal?: AbortSignal) {
  const response = await httpClient.post<unknown>(
    ADVANCED_ENDPOINT,
    buildPredictionRequest(values),
    { timeout: PREDICTION_TIMEOUT_MS, ...(signal ? { signal } : {}) },
  );
  return parseSuccess<AdvancedPredictionData>(response.data, predictionDataSchema);
}
