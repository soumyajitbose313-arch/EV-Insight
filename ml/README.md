# EV Insight ML workstream

**Status: Version 1 synthetic SOH model trained and exported.**

The notebooks create and verify the combined CSV, prepare the Version 1 synthetic battery SOH cohort, and visualize the data before training. The eight inputs and their units are defined in [the dataset contract](../docs/contracts/dataset.md). The [ML PRD](../docs/prd/EV_Insight_ML_PRD_Dataset_Updated.docx) covers training, evaluation and export.

## SOH model summary

FastAPI uses **SOH v1** by default. On 4,880 test observations from 390 synthetic batteries set aside for evaluation, **4,317 predictions (88.46%)** were within **5% of the reference SOH**. For example, a 60% reference counts predictions from 57% to 63%. [SOH v1 report](reports/synthetic_soh_v1/1.0.0/metrics.json)

The lowest labeled SOH in the training and test splits was **55%**. Predictions below that range lack labeled examples for comparison, and these results apply to synthetic data.

**SOH v2** is a candidate for lower health batteries. On test observations at or below 70% SOH, its average error fell from 6.66 to 3.16 percentage points. It produced 104 predictions above 100%, compared with one for v1. [SOH v2 comparison](reports/synthetic_soh_v2/2.0.0/metrics.json)

The reports are generated locally by [notebook 04](notebooks/04_train_and_evaluate_soh.ipynb) and [notebook 05](notebooks/05_improve_soh_model.ipynb).

## Run in VS Code

From the repository root, create a Python 3.11 or newer environment and install the notebook dependencies.

```powershell
python -m venv .venv
.\.venv\Scripts\python.exe -m pip install -r ml/requirements-notebooks.txt
```

Open the notebook with the VS Code Jupyter extension and choose the `.venv` Python kernel. On Linux or macOS, use `.venv/bin/python` in the install command.

| Notebook | Purpose | Status |
| --- | --- | --- |
| [00 Create the combined dataset](notebooks/00_create_combined_dataset.ipynb) | Create `data/processed/EV_Insight_combined_datasets.csv` from source files, or verify if already present | ✅ Complete |
| [01 Audit the combined CSV](notebooks/01_audit_combined_csv.ipynb) | Check SHA-256, exact column order, record widths, source counts and target availability against the tracked manifest | ✅ Complete |
| [02 Clean and prepare SOH](notebooks/02_clean_and_prepare_soh.ipynb) | Verify the CSV, audit and clean the synthetic cohort, freeze battery groups and export the training inputs | ✅ Complete |
| [03 Explore the data](notebooks/03_exploratory_data_analysis.ipynb) | Review source coverage, feature missingness, SOH and feature distributions, battery representation, and correlation/missingness heatmaps | ✅ Complete |
| [04 Train and evaluate XGBoost](notebooks/04_train_and_evaluate_soh.ipynb) | Fit and tune the synthetic SOH and average SOC experiments, score held-out batteries, and verify native model exports | ✅ Complete |

The notebooks look for `EV_Insight_combined_dataset_manifest.json` in `data/` or next to the prepared splits in `data/processed/synthetic_soh_v1/`. To create the CSV, notebook 00 uses `data/raw/archive_1/ev_battery_health.csv`, the three extracted label CSVs at `data/raw/battery_dataset{1,2,3}/label/label.csv`, and the original three `battery_dataset{1,2,3}.tar.gz` archives. The archives contain the 128 × 8 measurements for each segment. The notebook looks for them in `data/raw/` and then in Downloads. Set `EV_INSIGHT_ARCHIVE_DIR` before starting the Jupyter kernel if they are elsewhere.

Notebook 00 publishes the full CSV after its row counts, schema, byte size and checksum match the manifest. A full run can take several hours. If you already have a verified CSV, you can start with notebook 01. The merge, audit, cleaning, and plotting code lives in the notebooks. Each notebook contains the code it needs and imports its Python libraries directly.

Notebook 03 uses Matplotlib and Seaborn. Feature and SOH plots use only the development batteries from train and validation. The test set stays reserved for final evaluation.

## Prepared data for training (from Notebook 02)

Notebook 02 writes local files under `data/processed/synthetic_soh_v1/`:

- `train.csv`, `validation.csv` and `test.csv` contain the eight features, `state_of_health_pct`, and lineage fields. Select only the explicit feature list for X and pass `battery_id` separately when grouping observations.
- `manifest_audit.json` records the delivered CSV check.
- `data_quality_report.json` records observed ranges, missing values, exclusions and the preprocessing rules.
- `excluded_rows.csv` records the first exclusion reason for each rejected record.
- `split_manifest.json` records battery membership, counts, seed and partition hashes. Reserve test for the final evaluation. Combine train and validation only if training uses grouped cross-validation within the development cohort.

The preparation uses complete cases and retains values in their original units. There is no fitted preprocessing artifact to load for this version. The report documents the numeric domain checks the inference adapter should apply. The synthetic data supports an experimental SOH demonstration. EVBattery raw capacity and anomaly labels support separate research tracks. Generated CSVs, reports, archives, and model artifacts stay local.

## Trained model artifacts (from Notebook 04)

Install the training dependencies from the repository root with `.\.venv\Scripts\python.exe -m pip install -r ml/requirements-training.txt` and run notebook 04 using that environment. The notebook accepts the source manifest in `data/` or next to the prepared splits in `data/processed/synthetic_soh_v1/`. Its hash must match the manifest recorded by notebook 02.

Notebook 04 combines the development partitions, then compares the training mean, a single feature XGBoost model, and the eight feature XGBoost model with five battery grouped folds. The held-out battery split is reserved for the final score. Each SOH input keeps the ordered name, unit and domain from the dataset contract. The separate average SOC experiment uses `avg_state_of_charge_pct` from the original synthetic observations and excludes rows with unusable labels. Average SOC over an observation cannot substitute for a live SOC reading.

### Available model artifacts

| Artifact | Location | Description |
| --- | --- | --- |
| **Synthetic SOH v1** | `ml/model/synthetic_soh_v1/1.0.0/` | XGBoost SOH model for synthetic pack cohort. Contains: `soh_model.json`, `model_metadata.json`, `prediction_smoke_test.json` |
| **Synthetic Avg SOC v1** | `ml/model/synthetic_avg_soc_v1/1.0.0/` | Research artifact for average state-of-charge prediction |
| **Reports** | `ml/reports/<experiment>/1.0.0/` | Grouped fold assignments, search results, held-out metrics, prediction CSVs, diagnostic figures |

### Model artifact details (for backend integration)

**SOH model (`synthetic_soh_v1/1.0.0/`):**
- `soh_model.json` — Native XGBoost model (JSON format, loadable via `xgboost.Booster.load_model()`)
- `model_metadata.json` — Model name, version, feature contract, hyperparameters and evaluation metrics
- `prediction_smoke_test.json` — Sample held-out inputs with expected predictions for integration verification

**Features (8, in order per dataset contract):**
```csv
cycle_count,pack_capacity_kwh,avg_charging_power_kw,fast_charge_ratio,avg_depth_of_discharge_pct,avg_ambient_temp_c,voltage_avg_v,current_avg_a
```

- **Target** `state_of_health_pct` (percent, 0–100 in the training labels)
- **Prediction scope** `synthetic_pack_soh_experiment`
- **Training data** synthetic pack observations

Each model is loaded in a fresh Python process and checked against the pre-export predictions. The model and reports describe performance on synthetic observations.

## Backend integration contract

FastAPI loads the trained SOH model and metadata from `ml/model/synthetic_soh_v1/1.0.0/` by default. The service validates the artifact and serves `POST /api/v1/ml/predict` and `POST /api/v1/ml/predict-csv`. See the [API contract](../docs/contracts/api.md) for exact input and response shapes and the [backend README](../backend/README.md) for path overrides and startup checks.

## Next steps for ML

1. **Re-train if needed** — Run notebook 04 with new hyperparameters or data splits
2. **Export new version** — Increment version (e.g., `1.0.1` or `2.0.0`) in notebook 04
3. **Update backend config** — Point to new artifact paths after export
4. **Validate smoke test** — Ensure `prediction_smoke_test.json` matches backend expectations
5. **EVBattery track** — Separate research track for `evb_capacity_label_raw` / `evb_vehicle_anomaly_label` (see `dataset.md`)

## Files not in Git (kept local)

- `data/processed/EV_Insight_combined_datasets.csv` (1.3M rows)
- `data/raw/battery_dataset{1,2,3}.tar.gz` archives
- `.venv/`, `__pycache__/`, `*.pyc`
- Model artifacts in `ml/model/` (versioned, but large)
- Notebook outputs/plots
