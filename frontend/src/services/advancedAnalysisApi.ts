import { z } from 'zod';

import { optionalNumber, optionalWarnings, parseSuccess } from '@/services/envelope';
import { UnexpectedResponseError } from '@/services/apiError';
import { httpClient } from '@/services/httpClient';
import type { AdvancedPredictionRequest } from '@/types/requests';
import type { CsvPredictionData, CycleDecayData, CycleScenarioData, SohModelInfo } from '@/types/responses';

const csvPredictionSchema = z
  .object({
    model_name: z.string(),
    model_version: z.string(),
    prediction_scope: z.literal('synthetic_pack_soh_experiment'),
    limitation: z.string(),
    row_count: z.number().int().positive(),
    warnings: optionalWarnings,
    predictions: z.array(
      z.object({
        row_number: z.number().int().positive(),
        predicted_soh_percent: z.number(),
        warnings: optionalWarnings,
      }),
    ),
  })
  .refine(({ row_count, predictions }) => row_count === predictions.length);

export async function requestCsvPrediction(file: File, signal?: AbortSignal) {
  const body = new FormData();
  body.append('file', file);
  const response = await httpClient.post<unknown>('/api/v1/ml/predict-csv', body, {
    timeout: 60_000,
    ...(signal ? { signal } : {}),
  });
  try {
    return parseSuccess<CsvPredictionData>(response.data, csvPredictionSchema);
  } catch (error) {
    if (error instanceof z.ZodError) throw new UnexpectedResponseError();
    throw error;
  }
}
const modelInfoSchema = z.object({
  model_name: z.string(),
  model_version: z.string(),
  held_out_rows: z.number().nullable(),
  held_out_batteries: z.number().nullable(),
  held_out_metrics: z
    .object({
      mae_pp: optionalNumber,
      rmse_pp: optionalNumber,
      r2: optionalNumber,
    })
    .nullable(),
  scenario_bounds: z.record(z.string(), z.object({ min: z.number(), max: z.number() })).nullable(),
});

const scenarioSchema = z.object({
  model_name: z.string(),
  model_version: z.string(),
  points: z
    .array(
      z.object({
        cycle_count: z.number().int(),
        predicted_soh_percent: z.number(),
        warnings: optionalWarnings,
      }),
    )
    .min(2),
});

export async function requestModelInformation(signal: AbortSignal) {
  const response = await httpClient.get<unknown>('/api/v1/ml/model-info', { signal });
  return parseSuccess<SohModelInfo>(response.data, modelInfoSchema);
}

export async function requestCycleScenario(
  features: AdvancedPredictionRequest,
  end_cycle: number,
  { model_name, model_version }: CsvPredictionData,
  signal: AbortSignal,
) {
  const response = await httpClient.post<unknown>(
    '/api/v1/ml/cycle-scenario',
    { features, end_cycle, model_name, model_version },
    { signal },
  );
  const model = parseSuccess<CycleScenarioData & { model_name: string; model_version: string }>(
    response.data,
    scenarioSchema,
  );
  if (model.data.model_name !== model_name || model.data.model_version !== model_version) {
    throw new UnexpectedResponseError(model.meta?.request_id);
  }
  return model;
}

export async function requestCycleDecay(
  features: AdvancedPredictionRequest,
  end_cycle: number,
  include_cycle: number,
  { model_name, model_version }: CsvPredictionData,
  signal: AbortSignal,
) {
  const response = await httpClient.post<unknown>(
    '/api/v1/ml/cycle-decay',
    { features, end_cycle, include_cycle, model_name, model_version },
    { signal },
  );
  return parseSuccess<CycleDecayData & { model_name: string; model_version: string }>(
    response.data,
    scenarioSchema,
  );
}
