# EV Insight 5-Minute Hackathon Demo Script

## Opening

Hello everyone. We are **Code Hunterz**, and we are presenting **EV Insight**, a full-stack web application designed to help people understand the health and estimated range of an electric vehicle battery.

Buying or owning an EV can involve uncertainty because battery health information may be difficult to access and battery performance can significantly affect vehicle value, usable range, and ownership confidence. EV Insight addresses this problem with two assessment paths: a transparent capacity-based Quick Assessment and an experimental machine-learning Advanced Analysis.

## Product Tour

EV Insight has a public website and a protected dashboard. Users can choose between Quick Assessment and Advanced Analysis, while saved reports and account features remain available to signed-in users.

Start with the home page and briefly show the Home hero, battery formula, 3D vehicle presentation, and the Quick Assessment and Advanced Analysis entry cards.

## Quick Assessment Demo

Open Quick Assessment and use this example:

- Original battery capacity: `40 kWh`
- Measured battery capacity: `34 kWh`
- State of charge: `80%`
- Mixed energy consumption: `16 kWh/100 km`

Explain that SOH is calculated as measured capacity divided by original capacity, multiplied by 100:

`34 / 40 × 100 = 85%`

The result also shows 27.20 kWh of usable energy and an estimated mixed range of 170 km. Point out the warnings and limitations: this is a capacity-based estimate, not a safety inspection or range guarantee.

## Advanced Analysis Demo

Open Advanced Analysis and explain that the experimental model accepts eight battery measurements:

1. Cycle count
2. Pack capacity
3. Average charging power
4. Fast-charge ratio
5. Average depth of discharge
6. Ambient temperature
7. Average pack voltage
8. Average pack current

The user uploads a UTF-8 CSV, previews the observations, and the backend validates the file before XGBoost produces a predicted SOH for each row.

For the final demonstration, upload this real used-EV observation as a one-row CSV:

```csv
cycle_count,pack_capacity_kwh,avg_charging_power_kw,fast_charge_ratio,avg_depth_of_discharge_pct,avg_ambient_temp_c,voltage_avg_v,current_avg_a,battery_label
333,40,5.446741,0.087087087,25.0831,26.0,351.741351,15.484595,Nissan Leaf 2018
```

Name the file `used_ev_single_nissan_leaf.csv`.

Explain that this is only one real-EV observation, not the combined training dataset. It demonstrates that the interface can accept a real used-EV file and present a single-row result. The current model should return approximately `93.87%` predicted SOH for this example. The 3D battery view should show the same selected SOH, along with 37.55 kWh of derived remaining capacity and 26°C ambient temperature.

Important: the result is an experimental synthetic-model prediction, not a validated real-battery diagnosis.

## Battery decay and PDF

Open the **Battery decay** tab to show the model-generated SOH projection. It reruns the loaded XGBoost model across cycle counts while holding the other seven uploaded inputs fixed. Move over the interactive points to show the cycle and predicted SOH. The uploaded cycle count is marked separately.

Explain that this is a model scenario, not a real aging measurement or warranty forecast.

Click **Download PDF** to demonstrate the Advanced-only report export. The PDF contains the source filename, model details, batch metrics, prediction table, selected row inputs, warnings, limitations, and the synthetic-model disclaimer.

## Accounts and Saved Reports

Briefly show that signed-in users can save reports, reopen their history, and delete their own reports. Explain that report ownership is protected through Supabase Auth and Postgres row-level security.

## Architecture and Closing

Summarize the stack:

- React, TypeScript, Vite, and Three.js
- FastAPI and Pydantic
- XGBoost
- Supabase Auth and Postgres

Close with the limitation and future direction:

“EV Insight combines transparent calculation, experimental ML analysis, account support, and saved reports. With verified real-battery data, the model could be retrained and validated for real-world used-EV battery diagnosis.”

Thank you.
