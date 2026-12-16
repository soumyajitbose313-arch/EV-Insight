# EV Insight frontend

React, Vite and TypeScript. The specification is the Frontend PRD in `reference/`.

Current state: Home, the theme system, motion, the sign-in and sign-up screens (interface only), the
dashboard shell, Profile, the results views and the Quick Assessment and Advanced Analysis forms are
built. The forms call `POST /api/v1/assessments/quick` and `POST /api/v1/ml/predict` on the backend
at `VITE_API_BASE_URL`; without a backend they show a connection message. No service status is shown.

Owner choices that go beyond the PRD are listed in [`docs/DEVIATIONS.md`](docs/DEVIATIONS.md).

## Requirements

Node 22.22 or later in the 22 line, or Node 24 or later, with npm.

## Commands

Run these from `frontend/`.

| Command             | What it does                        |
| ------------------- | ----------------------------------- |
| `npm install`       | Install dependencies                |
| `npm run dev`       | Start the development server        |
| `npm run build`     | Type-check and build for production |
| `npm run preview`   | Serve the production build          |
| `npm run lint`      | Run ESLint                          |
| `npm run typecheck` | Run `tsc --noEmit`                  |
| `npm test`          | Run the tests once                  |
| `npm run format`    | Format with Prettier                |

## Environment

Copy `.env.example` to `.env`. A blank or missing variable takes its default.

| Variable                  | Default | Meaning                                             |
| ------------------------- | ------- | --------------------------------------------------- |
| `VITE_API_BASE_URL`       | none    | Backend address. Without it, no request is sent.    |
| `VITE_ENABLE_HEALTH_TONE` | `false` | SOH colour band wherever an SOH percentage is shown |
| `VITE_ENABLE_3D`          | `true`  | 3D battery pack (not built yet)                     |

For local development put `VITE_API_BASE_URL=http://127.0.0.1:8000` (or wherever the backend runs)
in your own `.env`. The address is built into the site, so set it before `npm run build`.

Flags accept `true` or `false`. `VITE_` values are public: never put secrets in them.

## Accounts

Sign in and sign up are interface only. Every call goes through the `AuthAdapter` interface in
`src/features/auth/authAdapter.ts`; the default `NotConnectedAdapter` creates, stores and sends
nothing, and after a submit the page says "Accounts are not connected yet. Nothing was saved." To
connect a provider, implement `AuthAdapter` and return it from `createAuthAdapter()` (marked "AUTH
PROVIDER HOOK-UP POINT"). Results are held in memory only (`src/features/results/ResultsStore.tsx`).
The app keeps the theme setting and, for the current tab, a preview-session flag with the audience
(see `src/features/auth/config.ts`). The sign-in gate is front-end only and is not security.

## Deploying

The site is static: `npm run build` writes it to `dist/`. Asset paths are root-relative, so serve it
from the root of a domain. `npm run preview` serves the build locally to check it first.

Before publishing:

- The API must use **HTTPS**. A site on `https://` cannot call an `http://` API; browsers block it
  as mixed content.
- The backend must allow the site's address (for example `https://your-site.netlify.app` or your
  own domain) in its **CORS** settings, or every API call fails.
- `VITE_` values are public. Never put secrets in them.

### Netlify

1. Push the repository, then in Netlify choose **Add new site → Import an existing project**.
2. Set **Base directory** `frontend`, **Build command** `npm run build`, **Publish directory**
   `frontend/dist`.
3. Under **Site configuration → Environment variables** add `VITE_API_BASE_URL` (for example
   `https://api.example.com`) and, if wanted, `VITE_ENABLE_HEALTH_TONE=true`.
4. Deploy. `public/_redirects` sends every path to `index.html`, so refreshing any page works.

### Vercel

1. Push the repository, then in Vercel choose **Add New → Project** and import it.
2. Set **Root Directory** to `frontend`. The framework is detected as Vite; `vercel.json` sets the
   build command, the `dist` output and the rewrite that lets any page be refreshed.
3. Under **Settings → Environment Variables** add `VITE_API_BASE_URL` and, if wanted,
   `VITE_ENABLE_HEALTH_TONE=true`, for Production (and Preview if you use it).
4. Deploy. After changing a variable, redeploy: values are built in.

### Your own domain

Add the domain in the Netlify or Vercel settings and follow their DNS steps. Then add the new address
to the backend's CORS settings. Social previews use the root-relative image
`/images/optimized/battery-1-small.jpg`; some services want a full URL, so edit `og:image` in
`index.html` to the full address once the domain is known.

### Build size

With the vendor split, the first visit to Home loads about 236 kB of compressed JavaScript (React
and the router 100 kB, Motion 65 kB, data libraries 54 kB, the app 16 kB) and 18 kB of compressed
CSS. Other pages load on demand: sign in and sign up 19 kB (with the form libraries), the dashboard
pieces 1 to 4 kB each.

## Design

Themes, fonts, motion and rules are in [`DESIGN.md`](DESIGN.md). `/design` shows the UI parts in every theme
and accent; it is not part of the production build.

## Images

Put originals in `assets-originals/` (not published), then run `node scripts/optimize-images.mjs`
to write the copies into `public/images/optimized/`. Names, sizes and alt text are in
`src/lib/pictures.ts`. Rights are tracked in
[`docs/credits.md`](docs/credits.md).

## Limitations

Response types in `src/types/responses.ts` and `src/services/advancedAnalysisContract.ts` are
placeholders until the real shapes are provided.
There is no demo mode, sample data or runtime mocking; MSW is used in tests only.
