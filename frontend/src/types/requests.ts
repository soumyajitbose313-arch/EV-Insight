/** Body of POST /api/v1/assessments/quick: the parts of PRD section 5.3 that the form collects. */
export type QuickAssessmentPayload = {
  battery: {
    original_capacity_kwh: number;
    current_measured_capacity_kwh: number;
    state_of_charge_percent: number;
  };
  consumption: {
    mixed_kwh_per_100km: number;
  };
};
