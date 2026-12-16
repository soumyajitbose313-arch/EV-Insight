# Deviations from the Frontend PRD

The Frontend PRD (v1.2, in `reference/`) is the specification. Each item below was chosen by the
owner and goes beyond it or changes it. Quick Assessment and Advanced Analysis still follow the PRD:
no made-up results or predictions, no demo data, no clamping of SOH, no safety or certification
claims, and results are never written to browser storage.

## Added pages

| Page or part                          | Route                                                          | What it is                                                                                                                                                                                               | Why                                                                       |
| ------------------------------------- | -------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------- |
| Sign in                               | `/sign-in?for=buyer\|seller`                                   | Interface only. The PRD says "do not add account features". Nothing is created, stored or sent: the `NotConnectedAdapter` in `src/features/auth/authAdapter.ts` answers every call with "not connected". | The owner wants the account screens designed now and connected later.     |
| Sign up                               | `/sign-up?for=…`                                               | As above, with confirm password, a confirmation box and a password strength hint.                                                                                                                        | As above.                                                                 |
| Dashboard                             | `/dashboard`                                                   | Shell with sidebar (drawer under 1024 px), two entry cards and the latest in-memory result of each kind.                                                                                                 | The owner wants a signed-in area. It needs no account and stores nothing. |
| Assessment pages inside the dashboard | `/quick-assessment`, `/advanced-analysis` and their `/results` | Same paths and behaviour as before, now drawn inside the dashboard shell.                                                                                                                                | Owner's layout choice.                                                    |
| Results                               | `/dashboard/results?tab=quick\|advanced`                       | The latest in-memory result of each kind, or an empty state.                                                                                                                                             | One place for both results.                                               |
| Guide                                 | `/dashboard/guide`                                             | Written help: what the numbers mean, where a measured capacity comes from, what to ask a seller, what a seller can provide, and the limits. No data and no requests.                                     | Owner's choice.                                                           |
| Profile                               | `/dashboard/profile`                                           | Theme and accent controls only, and the note that no profile is stored.                                                                                                                                  | Owner's choice. No personal fields.                                       |
| Result analysis slot                  | inside every results view                                      | `ResultAnalysisPanel`. Shows "Analysis summary is not connected yet" until a service supplies a summary. The frontend writes no summary text.                                                            | Reserved for a later backend feature.                                     |
| Charts slot                           | inside every results view                                      | `ResultCharts`. Empty until the response supplies series; it never computes values.                                                                                                                      | Reserved for a later backend feature.                                     |
| Pack explorer slot                    | inside every results view                                      | `PackExplorerSlot`, an empty container with a documented, unused props interface. No 3D library or model.                                                                                                | Reserved for a later interactive view.                                    |

## Changed behaviour

- **SOH colour band** (`src/lib/healthBand.ts`, behind `VITE_ENABLE_HEALTH_TONE`, off by default
  in code). The PRD says "do not invent health grades". The owner chose a display aid: 70 and above
  "Good remaining capacity" (green), 30 to under 70 "Moderate remaining capacity" (yellow), under 30
  "Low remaining capacity" (red), and above 100, negative, missing or not a number "Check the
  measurement" (slate). It replaces the earlier 80 / 60 band that applied to Quick results only, and
  now applies wherever an SOH percentage is shown. The number is always shown unchanged, with an icon
  and the label, and each coloured result carries the notice that the band is a display aid only.
  When the flag is off, no band, label or notice appears and the figures use the neutral accent.
- **Fixed line under every result**: "This is an estimate based on the data you supplied. It is not
  a safety inspection, certification or guarantee of range." Stronger than the PRD's "concise note",
  and identical for every result.
- **Formula and result sentence**: the formula is written out with the response's own numbers (for
  example "34 kWh measured / 40 kWh original = 85%") only when all three are in the response. The PRD
  allows explaining the formula; nothing is recomputed. This needs two fields that the placeholder
  response type did not have, `original_capacity_kwh` and `current_measured_capacity_kwh`, added as
  marked placeholders in `src/types/responses.ts`.
- **Header**: "Sign in" and "Sign up" replace "Start assessment". The Home call to action links to
  Quick Assessment and Sign up.
- **Sidebar items**: the owner's prompt listed two sets. The later one is used: Quick Assessment,
  Advanced Analysis, Results, Profile, Logout, with Guide added later between Results and Profile.
  The logo links to Home; `/dashboard` is reached from "Dashboard" in the public header.
- **Sign-in fields**: as the owner listed them, sign in and sign up both ask for name, email and
  password, plus city (seller). Most sites ask only for email and password
  to sign in; that is a one-line change in `AuthForm` if wanted.
- **API address**: there is no longer a built-in default (`http://127.0.0.1:8000`). Without
  `VITE_API_BASE_URL`, no request is sent.
- **No service status on screen**: the readiness strip on Home and the API and ML status chips in
  the dashboard top bar are removed, by the owner's instruction. The health hook, service and
  `ApiStatusIndicator` stay in the code, unrendered. A failed request or a 503 is reported with a
  safe message on the page that made the request, and nowhere else.
- **Single-row prediction instead of CSV upload. NEEDS THE TEAM LEAD'S APPROVAL.** The PRD specifies
  a CSV upload of eight pack-level features to `POST /api/v1/ml/predict-csv` with a row-by-row
  results table, and says `POST /api/v1/ml/predict` "is not required for MVP UI unless separately
  approved" (section 7.1). At the owner's instruction, Advanced Analysis has the same four inputs as
  Quick Assessment and sends the same nested JSON to `POST /api/v1/ml/predict` (60 s timeout). None
  of the PRD's eight model features is collected. The results page shows one predicted SOH. There is
  no upload, template, preflight or prediction table. The endpoint and shapes are not agreed with
  the backend team yet; see `src/services/advancedAnalysisApi.ts` and
  `src/services/advancedAnalysisContract.ts`.
- **Quick Assessment asks for four numbers.** At the owner's instruction the form has original
  capacity, current measured capacity, state of charge and one "Energy consumption" figure, which
  is sent as `consumption.mixed_kwh_per_100km`. The PRD's optional vehicle details, measurement
  source and date, and separate city and highway figures are not collected or sent.
- **Sign-in gate (front-end only, not security)**: `/dashboard` and everything under it,
  `/quick-assessment` and `/advanced-analysis` with their results routes redirect a signed-out
  visitor to `/sign-in?next=…`. "Signed in" means a preview session, which any valid-looking
  submit of the sign-in or sign-up form starts. No credential is checked, the code and pages are
  public, and anyone can set the flag in their browser. It shapes the navigation and protects
  nothing. Real access control must be enforced by the backend.
- **Preview session storage**: with `PERSIST_PREVIEW_SESSION` on (the default, in
  `src/features/auth/config.ts`), `sessionStorage` holds `ev-insight.preview-session` with a yes/no
  flag and the audience, so a refresh in the same tab keeps it. Never an email, name, password,
  token or result. Apart from this and the theme, the only browser storage is React Router's own
  `react-router-scroll-positions` (page paths and scroll offsets).

## Not done

- **3D battery pack** (`VITE_ENABLE_3D`): not built, by the owner's instruction for this step.
