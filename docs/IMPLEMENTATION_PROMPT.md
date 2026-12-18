# EV Insight Advanced Dashboard Implementation Prompt

Build the final EV Insight Advanced Analysis result experience from the uploaded CSV and the existing XGBoost SOH model.

## Goal

For every CSV upload, produce a polished analyst workspace that explains the model predictions, allows the user to inspect one observation at a time, shows how predicted SOH changes with cycle count, and exports the same result data as a detailed PDF. Do not create fake battery measurements or fake chart data.

## Required behavior

1. Use only the uploaded CSV rows and their backend predictions for the dashboard.
2. Preserve the existing 3D battery viewer. Pass the exact selected row and exact selected SOH to it.
3. Add a dedicated Battery decay tab.
4. Generate the decay curve by rerunning the loaded XGBoost artifact with changing cycle count while holding the other seven uploaded feature values fixed.
5. Use one model-generated point at the uploaded cycle count and include it clearly in the chart.
6. Generate evenly spaced cycle points from 0 to a safe preview end cycle, up to 5,000 cycles.
7. Do not interpolate, estimate, smooth, or invent battery-degradation percentages in the client.
8. Make every decay point interactive: hover, focus, and click show the cycle and predicted SOH.
9. Clearly state that the curve is a model scenario and not real aging, safety, warranty, or calendar-life evidence.
10. For a one-row upload, the dashboard range must show one value instead of `93.87–93.87%`.
11. Add a Download PDF button to Advanced Analysis results only.
12. The PDF must contain the filename, model name and version, batch metrics, prediction table, selected row inputs, warnings, limitations, and a clear synthetic-model disclaimer.
13. Keep saved Quick Assessment and single-prediction behavior unchanged.
14. Do not change the current 3D 3D model, pack geometry, or its controls.

## Recommended visual structure

- Left workspace navigation: Summary, Compare, Battery decay, Evidence, and Data table.
- Compact batch metrics across the top.
- Selected-observation panel beside a ranked comparison or evidence view.
- A large SVG battery-decay chart with axes, uploaded-cycle marker, hover tooltip, keyboard focus, and grid lines.
- A complete prediction table with CSV line, battery label, SOH, warning, and eight feature columns.
- A report panel generated only from the current upload.
- The 3D battery block immediately after the analytical content.

## Verification

Test with a one-row Nissan Leaf 2018 CSV:

```csv
cycle_count,pack_capacity_kwh,avg_charging_power_kw,fast_charge_ratio,avg_depth_of_discharge_pct,avg_ambient_temp_c,voltage_avg_v,current_avg_a,battery_label
333,40,5.446741,0.087087087,25.0831,26.0,351.741351,15.484595,Nissan Leaf 2018
```

Verify:

- The one-row SOH is the exact backend output.
- The range metric shows `93.87%`, not `93.87–93.87%`.
- The uploaded cycle point is marked.
- The 3D model shows the same SOH and 37.55 kWh derived remaining capacity.
- The decay tab contains model-generated points.
- The PDF contains the same selected result and uploaded input values.
- No old or previous CSV predictions appear in the report.
