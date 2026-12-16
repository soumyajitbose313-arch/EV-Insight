# EV Insight backend

FastAPI service for capacity based Quick Assessment and Advanced SOH prediction from the trained synthetic pack model.

## Run locally

Use Python 3.12, the version used to verify the service and model. From this `backend` directory:

```powershell
py -3.12 -m venv .venv
.\.venv\Scripts\python.exe -m pip install -r requirements-dev.txt
Copy-Item .env.example .env
.\.venv\Scripts\python.exe -m uvicorn app.main:app --reload
```

Open `http://127.0.0.1:8000/docs` for Swagger UI. The default CORS origin is `http://localhost:5173`; set `CORS_ORIGINS` in `.env` to a JSON list for another frontend origin. Run tests with:

```powershell
.\.venv\Scripts\python.exe -m pytest -q
```

## Endpoints

| Endpoint | Purpose |
| --- | --- |
| `GET /health` | Process liveness |
| `GET /health/ready` | Quick Assessment and model readiness |
| `POST /api/v1/assessments/quick` | SOH and range from supplied battery measurements |
| `POST /api/v1/ml/predict` | Predict SOH for one feature record |
| `POST /api/v1/ml/predict-csv` | Predict SOH for a CSV upload |

### Quick Assessment details
- Input: `vehicle` (optional), `battery` (required), `consumption` (required)
- Computes: SOH = `100 × measured_capacity / original_capacity`
- Outputs: SOH, capacity loss, remaining capacity, usable energy, range estimates per consumption profile
- Warnings: `RANGE_IS_ESTIMATE` (always), `MEASURED_CAPACITY_ABOVE_ORIGINAL`, `SOH_OUTSIDE_EXPECTED_RANGE`, `MEASUREMENT_SOURCE_UNVERIFIED`
- Rounding: SOH/capacity loss (1 decimal), energy (2 decimals), range (whole km)

## Model setup and API checks

The default artifact directory is `../ml/model/synthetic_soh_v1/1.0.0/` relative to the backend. Install `soh_model.json` and `model_metadata.json` there by copying the trained files or running ML notebook 04. Set `ML_MODEL_PATH` and `ML_METADATA_PATH` to use a different directory. Update an older `.env` if it still points to `model/`. Restart the API after installing or replacing the artifact.

Use `GET /health/ready` to check for `ml_analysis=available`. The API verifies the checksum and model contract at startup. Missing or incompatible artifacts return `503 ML_MODEL_UNAVAILABLE` for Advanced requests. Quick Assessment remains available.

Open Swagger at `/docs` to send the eight feature fields as JSON or upload a CSV under field `file`. The [API contract](../docs/contracts/api.md) defines responses and errors. The [dataset contract](../docs/contracts/dataset.md) has the exact CSV header.

| Setting | Default | Description |
| --- | --- | --- |
| `ML_ENABLED` | true | Load the trained artifact at startup |
| `MAX_UPLOAD_SIZE_MB` | 5 | CSV file size limit in MiB |
| `MAX_CSV_ROWS` | 5000 | Maximum data records per CSV |
| `SOH_WARNING_LOW_PCT` | 50 | Quick Assessment warning lower bound |
| `SOH_WARNING_HIGH_PCT` | 110 | Quick Assessment warning upper bound |
| `CORS_ORIGINS` | `["http://localhost:5173"]` | JSON list of frontend origins |

Run the tests with the trained model, metadata and prediction smoke test installed to include real prediction comparisons. To test an artifact in another folder, set `EV_INSIGHT_TEST_MODEL_DIR`. Model exports and evaluation CSVs are local files.
