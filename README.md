# EV Insight

Shared workspace for the EV Insight frontend, backend, and ML workstreams.

## Start here

1. Read the four current PRDs in `docs/prd/`.
2. Agree on `docs/contracts/api.md` and `docs/contracts/dataset.md` before parallel implementation. Update these files through a pull request when the contract changes.
3. Each developer creates a feature branch from `main` and opens a pull request for review.

This is a **project scaffold**. It contains no mock inference, trained model, or application implementation yet.

## Workstream ownership

| Folder | Primary owner | Responsibility |
| --- | --- | --- |
| `backend/` | Backend developer | FastAPI, Quick Assessment, CSV validation, model loading, API tests |
| `frontend/` | Frontend developer | React UI, forms, upload, results, API client; create this folder on the frontend branch |
| `ml/` | ML developer | Data audit, source-specific training, evaluation, model artifacts |
| `docs/contracts/` | Shared | API, dataset, feature, and model handoff contracts |
| `data/` | Shared local storage | Raw and processed data kept out of Git |

## Dataset rule

The combined CSV has 1,328,277 rows and 104 columns. Its download ZIP is delivered separately from this repository. Put the extracted `EV_Insight_combined_datasets.csv` in `data/processed/`. The tracked manifest is `data/EV_Insight_combined_dataset_manifest.json`.

The synthetic pack rows have `state_of_health_pct` for the experimental SOH demonstration. EVBattery charging segments have a different raw capacity target. Never train one SOH model on both source families. See `docs/contracts/dataset.md` and the ML PRD.

## GitHub collaboration

Repository: https://github.com/soumyajitbose313-arch/EV-Insight

The frontend folder has no starter files. Git does not track empty folders, so the frontend developer creates it on their branch.

Teammates clone the repository into their own folders. After cloning, each starts a branch:

```powershell
git switch -c feat/backend
# or feat/frontend / feat/ml
git push -u origin feat/backend
```

Open pull requests into `main`. Before new work, run `git fetch origin` and `git merge origin/main` on your feature branch. After a PR is merged, create the next branch from an updated `main`.

## Initial integration order

1. Approve API and ML feature contracts in `docs/contracts/`.
2. Backend builds Quick Assessment and health/readiness endpoints.
3. Frontend builds Quick Assessment against the agreed API.
4. ML trains and evaluates the synthetic SOH demonstration and delivers a versioned artifact with metadata.
5. Backend connects the artifact to Advanced Analysis; frontend connects its CSV upload and result view.

Keep the large CSV, raw archives, secrets, virtual environments, `node_modules`, and generated model files out of Git. The manifest and reproducible code belong in Git.
