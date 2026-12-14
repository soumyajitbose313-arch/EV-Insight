# API contract — draft for team approval

Base path: `/api/v1`. JSON fields use `snake_case`. Backend responses are authoritative.

| Endpoint | Purpose | State |
| --- | --- | --- |
| `GET /health` | Process liveness | Planned |
| `GET /health/ready` | Quick and ML capability readiness | Planned |
| `POST /api/v1/assessments/quick` | Capacity-based SOH and range | Planned |
| `POST /api/v1/ml/predict` | One compatible feature row | Planned |
| `POST /api/v1/ml/predict-csv` | CSV upload under multipart field `file` | Planned |

The Quick endpoint receives original capacity, current measured capacity, SOC, and at least one consumption value. It computes SOH as `100 × measured_capacity / original_capacity`; the model is not called.

The Advanced endpoint is an experimental synthetic-pack SOH demonstration. It accepts the eight numeric inputs in `dataset.md` and returns `predicted_soh_percent`, `model_name`, `model_version`, `prediction_scope=synthetic_pack_soh_experiment`, and warnings. The CSV endpoint preserves input row order and returns `row_number` for each prediction.

If the trusted trained artifact is unavailable, ML endpoints return HTTP 503 with `ML_MODEL_UNAVAILABLE`. Quick Assessment remains available. No runtime mock inference is allowed.

Before coding the UI or ML adapter, agree on the exact JSON request and response examples, allowed extra CSV columns, missing-value policy, and error details in a contract PR. The aligned backend, frontend, and ML PRDs contain the detailed starting specifications.
