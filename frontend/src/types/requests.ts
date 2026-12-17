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

export type AdvancedPredictionRequest = {
  cycle_count: number;
  pack_capacity_kwh: number;
  avg_charging_power_kw: number;
  fast_charge_ratio: number;
  avg_depth_of_discharge_pct: number;
  avg_ambient_temp_c: number;
  voltage_avg_v: number;
  current_avg_a: number;
};
