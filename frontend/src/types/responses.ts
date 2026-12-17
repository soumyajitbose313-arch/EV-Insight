/**
 * TODO: PLACEHOLDER RESPONSE TYPES. Replace with the real backend shapes when
 * they are provided. Only the success and error envelopes come from the
 * Frontend PRD (sections 7.2, 7.3 and 8.5). The field names inside `data` are
 * provisional, so every one of them is optional.
 */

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

/** TODO: placeholder. `data` of GET /health. */
export type HealthData = {
  status?: string;
};

/** TODO: placeholder. `data` of GET /health/ready. */
export type ReadinessData = {
  status?: string;
  quick_assessment?: string;
  ml_analysis?: string;
  ml_reason?: string;
};

/** TODO: placeholder. `data` of POST /api/v1/assessments/quick. */
export type QuickAssessmentData = {
  method?: string;
  soh_percent?: number;
  /** TODO: placeholder. Needed for the formula line; hidden when absent. */
  original_capacity_kwh?: number;
  /** TODO: placeholder. Needed for the formula line; hidden when absent. */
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

// The Advanced Analysis response type is in src/services/advancedAnalysisContract.ts.
