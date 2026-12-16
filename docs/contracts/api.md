# EV Insight API contract

Base path: `/api/v1`. JSON keys use `snake_case`. FastAPI serves Swagger UI at `/docs` and OpenAPI at `/openapi.json`.

| Endpoint | Purpose | State |
| --- | --- | --- |
| `GET /health` | Process liveness | Implemented |
| `GET /health/ready` | Capability readiness | Implemented |
| `POST /api/v1/assessments/quick` | Capacity-based SOH and range | Implemented |
| `POST /api/v1/ml/predict` | Trained artifact single prediction | Implemented |
| `POST /api/v1/ml/predict-csv` | Trained artifact CSV prediction | Implemented |

## Quick request

`vehicle` is optional metadata. `battery` and `consumption` are required. Capacities and supplied consumption values must be finite JSON numbers greater than zero. SOC must be a finite JSON number and in `0..100`; 0 and 100 are valid. At least one of city, highway, or mixed consumption is required. Extra fields are rejected. Vehicle age and odometer never affect the calculation.

```json
{
  "vehicle": {"make": "Example", "model": "EV", "model_year": 2020, "odometer_km": 50000},
  "battery": {"original_capacity_kwh": 40, "current_measured_capacity_kwh": 34, "state_of_charge_percent": 80, "measurement_source": "service report", "measurement_date": "2026-12-01"},
  "consumption": {"mixed_kwh_per_100km": 16}
}
```

SOH is `100 × measured_capacity / original_capacity`; remaining capacity is `original_capacity × SOH / 100`; usable energy is `remaining_capacity × SOC / 100`; range is `usable_energy × 100 / supplied_consumption`. Intermediate calculations retain full precision. SOH and capacity loss are rounded to one decimal, energy to two decimals, and range to nearest whole km. Missing consumption profiles are omitted. Measured capacity above original capacity is not clamped.

```json
{
  "success": true,
  "data": {
    "assessment_type": "quick", "method": "capacity_ratio",
    "soh_percent": 85.0, "capacity_loss_percent": 15.0,
    "estimated_remaining_capacity_kwh": 34.0,
    "state_of_charge_percent": 80.0, "usable_energy_kwh": 27.2,
    "range_estimates_km": {"mixed": 170},
    "consumption_assumptions": {"mixed": 16.0},
    "measurement_source": "service report", "measurement_date": "2026-12-01",
    "warnings": [{"code": "RANGE_IS_ESTIMATE", "message": "Range assumes the supplied consumption rates remain constant."}],
    "limitations": ["SOH is calculated from supplied capacities; it is not an ML prediction or independent battery test.", "Range is an estimate based on supplied consumption and SOC, without weather, terrain, or driving adjustments."]
  },
  "meta": {"api_version": "v1", "request_id": "<uuid>"}
}
```

Warning codes: `RANGE_IS_ESTIMATE` always; `MEASURED_CAPACITY_ABOVE_ORIGINAL` if measured capacity exceeds original; `SOH_OUTSIDE_EXPECTED_RANGE` if SOH falls outside the configured review bounds (defaults 50–110%); `MEASUREMENT_SOURCE_UNVERIFIED` if source is omitted. Warnings do not change calculations.

## Health and errors

- `GET /health` reports process liveness.
- `GET /health/ready` returns HTTP 200 with Quick Assessment available. When a compatible artifact loads at startup, ML analysis is available and `ml_reason` is null. Otherwise ML is unavailable with a reason of ml_disabled, model_artifact_not_found, model_artifact_incompatible, or model_runtime_unavailable.

Validation errors return HTTP 422. The response request ID is also in the `X-Request-ID` header.

```json
{
  "success": false,
  "error": {"code": "INVALID_INPUT", "message": "Request validation failed.", "details": [{"field": "battery.original_capacity_kwh", "issue": "Input should be greater than 0"}]},
  "meta": {"api_version": "v1", "request_id": "<uuid>"}
}
```

## Advanced SOH prediction

Both endpoints use the eight features and units in [dataset.md](dataset.md). Inputs must be finite. Cycle count must be a nonnegative whole number. Battery capacity and voltage must exceed zero, and average charging power must be nonnegative. Fast charge ratio is a fraction from 0 to 1, and depth of discharge is a percent from 0 to 100. Ambient temperature and current retain the supplied sign.

Send the eight fields as a JSON object to `POST /api/v1/ml/predict`. The success envelope includes `data.assessment_type=advanced_ml`, `predicted_soh_percent`, `model_name`, `model_version`, `prediction_scope=synthetic_pack_soh_experiment`, a `limitation`, and `warnings` as code and message objects.

Send one UTF-8 CSV under multipart field `file` to `POST /api/v1/ml/predict-csv`. Copy the exact header in the dataset contract. UTF-8 BOM is accepted and empty lines are skipped. Extra columns and reordered headers are rejected, and an invalid row rejects the upload. The success envelope includes `data.assessment_type=advanced_ml_csv`, the model details and scope, `row_count`, and an ordered `predictions` array. Each prediction contains a 1-based `row_number` among the data records, `predicted_soh_percent`, and row warnings.

Every successful Advanced response includes the synthetic data warning. If the model predicts a value outside 0 to 100, the API returns the original value with `SOH_PREDICTION_OUT_OF_RANGE`.

| Status | Error code | Meaning |
| --- | --- | --- |
| 400 | INVALID_CSV | Malformed CSV, encoding, or multipart upload |
| 413 | FILE_TOO_LARGE | File or multipart request exceeds the upload limit |
| 415 | UNSUPPORTED_FILE_TYPE | File name or content type is unsupported |
| 422 | MISSING_CSV_COLUMNS | A required feature header is absent |
| 422 | INVALID_CSV_HEADER | Columns are out of order or extra columns are present |
| 422 | INVALID_CSV_VALUE | A row contains a missing or invalid number |
| 422 | CSV_ROW_LIMIT_EXCEEDED | More than the configured number of data records |
| 500 | ML_INFERENCE_FAILED | The trained model could not produce a valid result |
| 503 | ML_MODEL_UNAVAILABLE | Advanced SOH has no compatible loaded artifact |

The default upload limits are 5 MiB and 5,000 data records. CSV value errors include a field path such as `file.rows.2.voltage_avg_v`. Quick Assessment remains available when the SOH artifact is unavailable.
