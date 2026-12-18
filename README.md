# <div align="center">EV Insight</div>

<div align="center">

**Understand EV battery health, usable energy, and estimated range.**

![React](https://img.shields.io/badge/React-19-20232A?logo=react)
![TypeScript](https://img.shields.io/badge/TypeScript-6-3178C6?logo=typescript&logoColor=white)
![FastAPI](https://img.shields.io/badge/FastAPI-0.168-009688?logo=fastapi&logoColor=white)
![Python](https://img.shields.io/badge/Python-3.12-3776AB?logo=python&logoColor=white)
![XGBoost](https://img.shields.io/badge/XGBoost-3.4.1-EC6C00)
![Supabase](https://img.shields.io/badge/Supabase-Auth%20%7C%20Postgres-3FCF8E?logo=supabase&logoColor=white)
![License](https://img.shields.io/badge/License-Hackathon%20Project-111827)

**Team Code Hunterz**

[Overview](#-overview) · [Features](#-features) · [Screenshots](#-screenshots) · [Architecture](#-architecture) · [Machine Learning](#-machine-learning) · [Project Structure](#-project-structure) · [API](#-api-summary) · [Setup](#-run-the-project-locally)

</div>

---

## 🚗 Overview

**EV Insight** is a full-stack EV battery-analysis platform for buyers and owners who need clearer information before making a purchase or ownership decision.

The project offers two assessment paths:

| Assessment | Method | Best For |
|---|---|---|
| **Quick Assessment** | Capacity-ratio calculation | A fast, transparent estimate using known battery measurements |
| **Advanced Analysis** | XGBoost model prediction | Experimental row-by-row SOH analysis from battery operation data |

A Quick Assessment answers questions such as:

- What percentage of the original battery capacity remains?
- How much capacity has been lost?
- How much usable energy is available at the current charge?
- What is the approximate range for city, highway, or mixed consumption?

Advanced Analysis accepts an eight-feature CSV and demonstrates how structured battery measurements can be used for machine-learning predictions.

> ⚠️ EV Insight is an educational and hackathon demonstration. Quick results are estimates, and the advanced model is trained on synthetic data and is not validated for real EV battery diagnosis.

---

## ✨ Features

### 🔋 Quick Battery Assessment

- Enter original capacity, measured capacity, SOC, and consumption.
- Calculate SOH using:

  ```text
  SOH (%) = Measured Capacity / Original Capacity × 100
  ```

- Estimate usable energy:

  ```text
  Usable Energy = Remaining Capacity × SOC / 100
  ```

- Estimate range for each supplied driving profile.
- Receive structured warnings and limitations.
- Detect measurements outside the configured SOH review range.
- Preserve signed-out calculation access.

### 🧠 Advanced Battery Analysis

- Upload a UTF-8 CSV containing up to 5,000 observations.
- Download the recommended CSV template.
- Preview recognized values before submitting.
- Validate headers, units, domains, finite numbers, file size, and row count.
- Run single-row or batch XGBoost predictions.
- View model name, version, scope, and synthetic-data warning.
- Explore SOH across cycle counts within verified development bounds.
- Return original out-of-range predictions instead of silently clipping them.

### 👤 Accounts and Saved Reports

- Supabase email/password authentication.
- HttpOnly access and refresh cookies.
- Buyer/seller account variants.
- Email confirmation and password recovery flows.
- Profile avatar selection.
- Save Quick and Advanced reports.
- Filter, reopen, paginate, and delete report history.
- Idempotency protection against duplicate report saves.
- Row-level ownership protection in Supabase Postgres.

### 🎨 Product Experience

- Carbon, dark, light, and live system themes.
- Six accent choices.
- Separate health meaning colours from UI accent colours.
- Responsive desktop and mobile navigation.
- Full-height mobile drawers.
- Glass surfaces and restrained motion.
- Reduced-motion support.
- Accessible fields, tabs, dialogs, focus states, and contrast.
- Self-hosted Sora, Manrope, and JetBrains Mono fonts.
- Three.js battery and vehicle presentation components.

---

## 📸 Screenshots

Screenshots are stored in [`docs/screenshots/`](docs/screenshots/).

### Public Home Page

![EV Insight home page](docs/screenshots/01-home.png)

### Sign-In Experience

![EV Insight sign-in page](docs/screenshots/02-sign-in.png)

### Quick Assessment Result

![EV Insight Quick Assessment result](docs/screenshots/03-quick-result.png)

The Quick Assessment result shows a **transparent capacity-based SOH calculation**. Using a measured capacity of **34 kWh** against an original capacity of **40 kWh**, the example result shows:

- **85% State of Health**
- **15% capacity loss**
- **34 kWh remaining capacity**
- **80% entered SOC**
- **27.2 kWh usable energy**
- **170 km estimated mixed-driving range**

This result also shows the calculation method, capacity comparison, 3D battery readout, warnings, limitations, and request ID. The result explicitly distinguishes the calculation from an ML prediction or independent battery test.

### Advanced Analysis Result

![EV Insight single-observation Advanced Analysis result](docs/screenshots/13-single-real-ev-nissan-leaf-full.png)

A single-used-EV CSV can be uploaded for one row of experimental SOH analysis. In this example, the Nissan Leaf 2018 observation produced:

- **93.87% predicted SOH**
- **37.55 kWh derived remaining capacity**
- **26°C ambient temperature**
- **No row-level prediction warning**
- **One observation shown in the complete dashboard**

The result workspace includes a selected-observation summary, evidence sections, a complete prediction table, an upload-specific report, and the 3D battery view. Advanced outputs remain experimental and are not validated for real EV battery diagnosis.

Additional views from the running application include:

- Quick Assessment form and live result dashboard.
- Advanced Analysis CSV preview and batch result dashboard.
- Saved report history.
- Account profile and avatar selection.
- Interactive guide and battery-pack presentation.

---

## 🏗️ Architecture

```mermaid
flowchart LR
    Browser[React + TypeScript UI] -->|JSON / Multipart CSV| API[FastAPI Backend]
    API --> Quick[Quick Capacity Calculator]
    API --> Model[XGBoost SOH Model]
    API --> Auth[Supabase Auth]
    API --> DB[Supabase Postgres]
    Auth --> Browser
    DB --> Browser

    subgraph ML
        Data[Combined EV Dataset] --> Training[Training Notebooks]
        Training --> Artifact[XGBoost JSON Artifact]
        Artifact --> Model
    end
```

### Frontend

| Technology | Purpose |
|---|---|
| React 19 | Component-based UI |
| TypeScript | Static application typing |
| Vite | Development server and production build |
| React Router | Public, auth, dashboard, and report routes |
| React Hook Form + Zod | Form state and validation |
| TanStack Query | Safe data/request management |
| Axios | HTTP client |
| Motion | Page and component animation |
| Tailwind CSS | Utility styling and design tokens |
| Three.js | 3D/battery presentation |
| Vitest + Testing Library | Frontend unit and interaction tests |

### Backend

| Technology | Purpose |
|---|---|
| Python 3.12 | Backend runtime |
| FastAPI | REST API, Swagger, validation |
| Pydantic | Request and response schemas |
| NumPy | Prediction matrix creation |
| XGBoost | Native SOH inference |
| httpx | Supabase HTTP communication |
| python-multipart | CSV upload handling |

### Accounts and Storage

| Technology | Purpose |
|---|---|
| Supabase Auth | User accounts, email flows, and sessions |
| Supabase Postgres | Private assessment report storage |
| HttpOnly cookies | Browser session storage |
| RLS policies | Read/delete report ownership |

---

## 🧠 Machine Learning

### SOH Model Contract

The currently configured backend model is:

- **Model:** `xgboost_soh_regressor`
- **Version:** `1.0.0`
- **Framework:** XGBoost
- **Target:** `state_of_health_pct`
- **Prediction scope:** Synthetic pack SOH experiment
- **Artifact:** `ml/model/synthetic_soh_v1/1.0.0/soh_model.json`

The held-out model metrics shipped with the v1 artifact are:

| Metric | Value |
|---|---:|
| Held-out rows | 4,880 |
| Held-out batteries | 390 |
| MAE | 1.976 percentage points |
| RMSE | 2.940 percentage points |
| R² | 0.825 |
| Out-of-range predictions | 1 |

### Eight Model Features

| Feature | Unit | Validation |
|---|---|---|
| `cycle_count` | count | Non-negative whole number |
| `pack_capacity_kwh` | kWh | Greater than zero |
| `avg_charging_power_kw` | kW | Zero or greater |
| `fast_charge_ratio` | fraction | 0 to 1 |
| `avg_depth_of_discharge_pct` | percent | 0 to 100 |
| `avg_ambient_temp_c` | °C | Finite number |
| `voltage_avg_v` | V | Greater than zero |
| `current_avg_a` | A | Finite; source sign preserved |

Preprocessing is intentionally simple:

- Reject missing and non-finite values.
- Keep original units.
- Do not scale, impute, clip, or transform inputs.
- Verify feature order and model checksum at startup.
- Reject an incompatible artifact instead of silently using it.

### Additional ML Artifacts

| Artifact | Target | Role |
|---|---|---|
| Synthetic SOH v1 | `state_of_health_pct` | Current backend default |
| Synthetic SOH v2 | `state_of_health_pct` | Improved experimental candidate |
| Synthetic average SOC v1 | `avg_state_of_charge_pct` | Separate research experiment |

The average-SOC model has a separate target and must not be presented as current or real-time battery SOC.

---

## 📊 Dataset Separation

The combined dataset contract is important for model integrity:

| Source | Rows | Target | Split Group |
|---|---:|---|---|
| `synthetic_pack` | 50,000 | `state_of_health_pct` | `battery_id` |
| `evbattery_charging` | 1,278,277 | EVBattery capacity/anomaly labels | `evb_vehicle_key` |

The EVBattery capacity target is source-specific raw capacity data. It is **not SOH percent** and is never mixed with the synthetic SOH training target.

For the SOH model:

- Exclude direct complements such as `capacity_fade_pct`.
- Exclude remaining useful life, failure risk, degradation category, IDs, and EVBattery-only fields.
- Fit preprocessing only on training groups.
- Verify the dataset and split manifest checksums.
- Use battery-level grouping so held-out batteries do not leak into training.

Official contracts:

- [API contract](docs/contracts/api.md)
- [Dataset contract](docs/contracts/dataset.md)
- [Frontend design system](frontend/DESIGN.md)
- [PRD documents](docs/prd/)

---

## 📡 API Summary

FastAPI serves Swagger at [`/docs`](http://127.0.0.1:8000/docs) and OpenAPI at [`/openapi.json`](http://127.0.0.1:8000/openapi.json).

| Route | Purpose |
|---|---|
| `GET /health` | Process liveness |
| `GET /health/ready` | Model and service readiness |
| `POST /api/v1/assessments/quick` | Capacity-based SOH and range |
| `POST /api/v1/ml/predict` | Single JSON SOH prediction |
| `POST /api/v1/ml/predict-csv` | Batch CSV SOH prediction |
| `GET /api/v1/ml/model-info` | Model metadata and verified bounds |
| `POST /api/v1/ml/cycle-scenario` | Cycle-count SOH scenario |
| `POST /api/v1/auth/*` | Sign-up, sign-in, profile, recovery, and session operations |
| `GET/POST/DELETE /api/v1/reports` | Saved report history and ownership operations |

Responses use consistent success/error envelopes and include a request ID. Every validation response includes field-level details where available.

See the complete contract in [docs/contracts/api.md](docs/contracts/api.md).

---

## 📁 Project Structure

```text
EV Insight/
├── backend/
│   ├── app/
│   │   ├── api/v1/             # Health, Quick, ML, Auth, and Reports routes
│   │   ├── core/               # Settings, request context, and error handling
│   │   ├── schemas/            # Pydantic request and response models
│   │   └── services/           # Calculations, CSV, model, and Supabase services
│   └── tests/                  # Backend unit and integration tests
├── frontend/
│   ├── public/                 # Public favicons and static assets
│   ├── src/
│   │   ├── app/                # App providers, routing, and theme
│   │   ├── components/         # Shared UI and motion components
│   │   ├── features/           # Assessment, auth, home, and results features
│   │   ├── layouts/            # Public and dashboard layouts
│   │   ├── lib/                # Theme and helper modules
│   │   ├── pages/              # Route-level pages
│   │   ├── services/           # API clients and response handling
│   │   └── styles/             # Design tokens and motion values
│   └── package.json
├── ml/
│   ├── model/                  # Versioned XGBoost artifacts and metadata
│   ├── notebooks/              # Audit, preparation, training, and evaluation
│   ├── reports/                # Diagnostics and held-out result tables
│   └── requirements-*.txt
├── data/
│   ├── raw/                    # Local source archives
│   └── processed/              # Combined CSV and prepared splits
├── docs/
│   ├── contracts/              # API and dataset contracts
│   ├── prd/                    # Product, frontend, backend, and ML PRDs
│   └── screenshots/            # README screenshots
└── supabase/
    ├── migrations/             # Assessment report table and RLS policies
    └── README.md               # Supabase setup guide
```

Large datasets, model artifacts, environment files, virtual environments, and `node_modules` are local/generated resources rather than normal source edits.

---

## ▶️ Run the Project Locally

The project runs as **two separate local processes** (FastAPI backend + Vite React frontend) in **two separate terminals** running at the same time.

### 1. Requirements

- Windows 10/11 (PowerShell) — macOS/Linux also supported with standard `python3.12` / `source .venv/bin/activate`
- Python `3.12`
- Node.js `22.22+`, `24+`, or `26+`
- `npm`
- Supabase project (hosted) or Supabase CLI local stack — required only if you want sign-up, sign-in, and saved report history

### 2. Clone the Repository

```powershell
git clone https://github.com/soumyajitbose313-arch/EV-Insight.git
cd EV-Insight
```

### 3. Configure Environment Files

Create the local `.env` files from the provided examples if they do not already exist:

```powershell
# From the repository root:
if (-not (Test-Path backend/.env)) { Copy-Item backend/.env.example backend/.env }
if (-not (Test-Path frontend/.env)) { Copy-Item frontend/.env.example frontend/.env }
```

- **`backend/.env`**:
  - Leave `SUPABASE_URL`, `SUPABASE_PUBLISHABLE_KEY`, and `SUPABASE_SECRET_KEY` empty for calculation-only local use (Quick Assessment and Advanced ML Analysis work without Supabase).
  - Fill in all three Supabase variables (and set `APP_ORIGIN=http://localhost:5173`) to enable authentication and saved reports.
- **`frontend/.env`**:
  - Keep `VITE_API_BASE_URL=same-origin` and `API_PROXY_TARGET=http://127.0.0.1:8000` so Vite proxies `/api/*` and `/health*` directly to the backend.

### 4. Start the Backend (Terminal 1)

Open your **first terminal** in the repository root and start FastAPI on port `8000`:

**First-time setup & start:**

```powershell
cd backend
py -3.12 -m venv .venv
.\.venv\Scripts\Activate.ps1
python -m pip install --upgrade pip
python -m pip install -r requirements.txt
python -m uvicorn app.main:app --host 127.0.0.1 --port 8000 --reload
```

> **Note:** If you have multiple Python versions installed and `py -3.12` is not registered on Windows, create the virtual environment directly with your Python 3.12 executable (for example `& "$env:LOCALAPPDATA\Programs\Python\Python312\python.exe" -m venv .venv`), or run `uvicorn` directly with that Python 3.12 executable if dependencies are already installed.

**Subsequent starts (when `.venv` is already set up):**

```powershell
cd backend
.\.venv\Scripts\Activate.ps1
python -m uvicorn app.main:app --host 127.0.0.1 --port 8000 --reload
```

Keep this terminal running. Verify the backend directly at:

- API root / Swagger docs: <http://127.0.0.1:8000/docs>
- Health check: <http://127.0.0.1:8000/health>
- ML & service readiness: <http://127.0.0.1:8000/health/ready>

### 5. Start the Frontend (Terminal 2)

Open a **second terminal** in the repository root and start Vite on port `5173`:

**First-time setup & start:**

```powershell
cd frontend
npm ci
npm run dev
```

**Subsequent starts:**

```powershell
cd frontend
npm run dev
```

Keep this terminal running alongside the backend terminal, then open the app in your browser at:

```text
http://localhost:5173
```

> **Important for Authentication:** Always open the app through the Vite frontend URL (`http://localhost:5173`, matching `APP_ORIGIN` in `backend/.env`), not directly on port `8000`. Vite proxies same-origin `/api/*` and `/health*` requests to `http://127.0.0.1:8000`, which allows HttpOnly session cookies and `Origin` checks to work properly without CORS or cookie errors.

### 6. Configure Supabase Accounts and Reports (Optional)

Only required for sign-in, sign-up, and saved reports:

1. In `backend/.env`, set:

   ```text
   SUPABASE_URL=
   SUPABASE_PUBLISHABLE_KEY=
   SUPABASE_SECRET_KEY=
   APP_ORIGIN=http://localhost:5173
   ```

2. Keep `SUPABASE_SECRET_KEY` server-side (never expose it in `frontend/.env`).
3. Enable email/password authentication in Supabase Auth (see `supabase/config.toml` for local CLI defaults, including `enable_confirmations = false`).
4. Configure redirect URLs:

   ```text
   http://localhost:5173/auth/confirm
   http://localhost:5173/auth/reset
   ```

5. Apply [`supabase/migrations/20261217000100_assessment_reports.sql`](supabase/migrations/20261217000100_assessment_reports.sql).

For local Supabase:

```powershell
supabase migration up --local
```

For hosted Supabase, apply the migration through SQL Editor or the project migration workflow.

Complete setup details are documented in [supabase/README.md](supabase/README.md).

---

## 🧪 Run Tests

### Frontend

```powershell
cd frontend
npm run typecheck
npm run lint
npm test
npm run build
```

### Backend

```powershell
cd backend
python -m pip install -r requirements-dev.txt
python -m pytest
```

The test suite includes:

- Quick calculation behavior.
- Advanced single and CSV prediction.
- CSV and domain validation.
- Model readiness.
- Supabase account/report behavior.
- Frontend routing and authentication.
- Theme, contrast, result, and report UI behavior.

---

## 🔐 Security and Privacy Notes

- Report mutations require the exact configured app origin and `X-EV-Request: 1`.
- Account and report responses use `Cache-Control: no-store`.
- Passwords and session tokens are not stored in report records.
- Supabase row-level security protects report ownership.
- Missing and inaccessible report IDs return the same report-not-found response.
- Model artifacts are verified through metadata and SHA-256 checksums.
- Calculation APIs remain available if report storage or ML configuration is unavailable.

---

## ⚠️ Limitations

- Quick Assessment is based only on supplied capacity and consumption values.
- Range ignores weather, terrain, traffic, temperature, driving style, and safety margins.
- It does not verify physical battery condition or safety.
- Advanced predictions come from synthetic pack data.
- The model does not establish real EV battery health or provide a manufacturer-grade diagnosis.
- The cycle scenario describes model behavior within observed development bounds, not guaranteed real-world coverage.
- EVBattery source-specific capacity labels are not percentage SOH.

---

## 🗺️ Future Improvements

- Retrain and validate on real, diverse EV battery telemetry.
- Add temperature, driving mode, and battery-chemistry adjustments.
- Support live BMS or OBD/CAN uploads.
- Add uncertainty intervals and confidence explanations.
- Add battery-safety and diagnostic checks.
- Expand report export to PDF or shareable links.
- Increase model interpretability and feature contribution analysis.
- Add continuous model monitoring and artifact version management.

---

## 👥 Team

### Code Hunterz

EV Insight was built as a hackathon full-stack project combining transparent capacity calculations, experimental machine-learning analysis, product-grade UI, authentication, and private report history.

---

<div align="center">

**EV Insight — Code Hunterz**

<sub>Battery evidence with clear limits.</sub>

</div>
