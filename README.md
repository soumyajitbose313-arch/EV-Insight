# EV Insight

EV Insight estimates battery health and driving range. This repo contains the frontend, API, and model training notebooks.

## Start here

1. Read the four current PRDs in `docs/prd/`.
2. Agree on `docs/contracts/api.md` and `docs/contracts/dataset.md` before parallel implementation. Update these files through a pull request when the contract changes.
3. Each developer creates a feature branch from `main` and opens a pull request for review.

**Advanced Analysis backend is implemented.** Quick Assessment, health checks, and the single and CSV SOH prediction endpoints are available. The model files are delivered separately.

## Workstream ownership

| Folder | Primary owner | Responsibility |
| --- | --- | --- |
| `frontend/` | Frontend developer | React interface for Quick Assessment and Advanced Analysis |
| `backend/` | Backend developer | FastAPI, Quick Assessment, CSV validation, model loading, API tests, Advanced SOH endpoints |
| `ml/` | ML developer | Data audit, source-specific training, evaluation, model artifacts |
| `docs/contracts/` | Shared | API, dataset, feature, and model handoff contracts |
| `data/` | Shared local storage | Raw and processed data kept out of Git |

## Dataset rule

The combined CSV has 1,328,277 rows and 104 columns. Its download ZIP is delivered separately from this repository. Put the extracted `EV_Insight_combined_datasets.csv` in `data/processed/`. Place the delivered manifest in `data/` or next to the prepared splits in `data/processed/synthetic_soh_v1/`.

The synthetic pack rows have `state_of_health_pct` for the experimental SOH demonstration. EVBattery charging segments have a different raw capacity target. Never train one SOH model on both source families. See `docs/contracts/dataset.md` and the ML PRD.

## GitHub collaboration

Repository: https://github.com/soumyajitbose313-arch/EV-Insight

Teammates clone the repository into their own folders. After cloning, each starts a branch:

```powershell
git switch -c feat/backend
# or feat/frontend / feat/ml
git push -u origin feat/backend
```

Open pull requests into `main`. Before new work, run `git fetch origin` and `git merge origin/main` on your feature branch. After a PR is merged, create the next branch from an updated `main`.

## Run the app locally

1. Start FastAPI using the [backend setup guide](backend/README.md).
2. Copy `frontend/.env.example` to `frontend/.env`. Vite forwards same-origin API calls to FastAPI.
3. Run `npm ci` and `npm run dev` in `frontend/`. Open `http://localhost:5173`. For sign-in and saved reports, follow the [Supabase setup](supabase/README.md).

## Backend and ML handoff

- Quick Assessment at `POST /api/v1/assessments/quick` uses input measurements.
- Advanced SOH predictions use the trained model at `ml/model/synthetic_soh_v1/1.0.0/`.
- Check `GET /health/ready` for model availability, then send JSON to `POST /api/v1/ml/predict` or a multipart CSV to `POST /api/v1/ml/predict-csv`.
- The average SOC artifact at `ml/model/synthetic_avg_soc_v1/1.0.0/` supports its separate research experiment.

See the [backend setup](backend/README.md), [API contract](docs/contracts/api.md), and [ML instructions](ml/README.md).

Keep the large CSV, raw archives, secrets, virtual environments, `node_modules`, and generated model files out of Git. The manifest and reproducible code belong in Git.
