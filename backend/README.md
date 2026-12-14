# Backend workstream

Implement the FastAPI service described in `../docs/prd/EV_Insight_Backend_PRD_Dataset_Updated.docx`. Start with Quick Assessment and health/readiness. Add CSV validation and model inference only against the agreed contracts in `../docs/contracts/` and the trained ML artifact.

Suggested modules: `app/api/v1/`, `app/schemas/`, `app/services/`, `app/ml/`, and `tests/`. Keep generated model files under `model/`; Git ignores them.
