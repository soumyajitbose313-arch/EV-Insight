# Dataset and model feature contract

Verify the combined CSV against `EV_Insight_combined_dataset_manifest.json` before training. The notebooks accept the manifest in `data/` or alongside the prepared splits in `data/processed/synthetic_soh_v1/`.

| Source filter | Rows | Training target | Split group | Status |
| --- | ---: | --- | --- | --- |
| `source_dataset == synthetic_pack` | 50,000 | `state_of_health_pct` | `battery_id` | Version 1 experimental SOH demo |
| `source_dataset == evbattery_charging` | 1,278,277 | `evb_capacity_label_raw` or `evb_vehicle_anomaly_label` | `evb_vehicle_key` | Separate research track |

EVBattery `evb_capacity_label_raw` has source-specific raw units. It is **not SOH percent** and must not be mixed into the synthetic SOH target. Only 585,922 EVBattery segments have a positive raw capacity label. See the manifest for filtering and lineage details.

## Version 1 synthetic SOH inputs

CSV header, in order:

```csv
cycle_count,pack_capacity_kwh,avg_charging_power_kw,fast_charge_ratio,avg_depth_of_discharge_pct,avg_ambient_temp_c,voltage_avg_v,current_avg_a
```

| Feature | Unit |
| --- | --- |
| `cycle_count` | count |
| `pack_capacity_kwh` | kWh |
| `avg_charging_power_kw` | kW |
| `fast_charge_ratio` | fraction 0–1 |
| `avg_depth_of_discharge_pct` | percent |
| `avg_ambient_temp_c` | °C |
| `voltage_avg_v` | V |
| `current_avg_a` | A, source sign preserved |

Target: `state_of_health_pct`. Exclude `capacity_fade_pct` (direct SOH complement), `remaining_useful_life_cycles`, `failure_risk_label`, `degradation_category`, all IDs, and all EVBattery-only fields from the model features. Fit preprocessing on training groups only and export it with the model. The complete training rules are in the ML PRD.
