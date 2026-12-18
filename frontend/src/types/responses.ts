export type ResponseMeta = {
  request_id?: string;
  api_version?: string;
};

export type ApiSuccess<T> = {
  success: true;
  data: T;
  meta?: ResponseMeta;
};

export type ApiErrorDetail = {
  field?: string;
  issue?: string;
  message?: string;
};

export type ApiFailure = {
  success: false;
  error: {
    code: string;
    message: string;
    details?: ApiErrorDetail[];
  };
  meta?: ResponseMeta;
};

/** Warnings may arrive as `{ code, message }` objects or as plain strings. */
export type ApiWarning = string | { code?: string; message?: string };

/** `data` of GET /health. */
export type HealthData = {
  status?: string;
};

/** `data` of GET /health/ready. */
export type ReadinessData = {
  status?: string;
  quick_assessment?: string;
  ml_analysis?: string;
  ml_reason?: string | null;
};

/** `data` of POST /api/v1/assessments/quick. */
export type QuickAssessmentData = {
  method?: string;
  soh_percent?: number;
  /** Needed for the formula line; hidden when absent. */
  original_capacity_kwh?: number;
  /** Needed for the formula line; hidden when absent. */
  current_measured_capacity_kwh?: number;
  state_of_charge_percent?: number;
  capacity_loss_percent?: number;
  estimated_remaining_capacity_kwh?: number;
  usable_energy_kwh?: number;
  range_estimates_km?: {
    city?: number;
    highway?: number;
    mixed?: number;
  };
  warnings?: ApiWarning[];
  limitations?: string[];
};

export type AdvancedPredictionData = {
  model_name?: string;
  model_version?: string;
  prediction_scope?: string;
  limitation?: string;
  predicted_soh_percent?: number;
  warnings?: ApiWarning[];
};

export type CsvPredictionData = {
  model_name: string;
  model_version: string;
  prediction_scope: 'synthetic_pack_soh_experiment';
  limitation: string;
  row_count: number;
  warnings?: ApiWarning[];
  predictions: { row_number: number; predicted_soh_percent: number; warnings?: ApiWarning[] }[];
};
export type SohModelInfo = {
  model_name: string;
  model_version: string;
  held_out_rows: number | null;
  held_out_batteries: number | null;
  held_out_metrics: { mae_pp?: number; rmse_pp?: number; r2?: number } | null;
  scenario_bounds: Record<string, { min: number; max: number }> | null;
};

export type CycleScenarioData = {
  points: { cycle_count: number; predicted_soh_percent: number; warnings?: ApiWarning[] }[];
};

export type CycleDecayData = {
  points: { cycle_count: number; predicted_soh_percent: number; warnings?: ApiWarning[] }[];
};
