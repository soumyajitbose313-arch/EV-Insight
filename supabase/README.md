# Supabase setup

EV Insight uses Supabase Auth for accounts and Postgres for private Quick Assessment and single SOH reports. FastAPI sets the browser's session cookies and saves reports using the same calculation and model functions as the existing API.

## Local development

1. Install backend requirements and frontend dependencies using the root README.
2. Copy `backend/.env.example` to `backend/.env`. Set `SUPABASE_URL`, `SUPABASE_PUBLISHABLE_KEY`, and `SUPABASE_SECRET_KEY` from the project's API Keys settings. Keep the secret key server-side. Auth can connect with the URL and publishable key. Saving reports also needs the secret key and the migration below.
3. Start FastAPI at `http://127.0.0.1:8000`. Copy `frontend/.env.example` to `frontend/.env` and run `npm run dev`. Open `http://localhost:5173`, which matches the default `APP_ORIGIN`. For another address, update `APP_ORIGIN` to exactly match the browser origin without a trailing slash.
4. Apply [the report migration](migrations/20261217000100_assessment_reports.sql) to your development database. With a Supabase CLI development stack use `supabase migration up --local`. For a hosted project, apply it using the project migration workflow or SQL Editor after verifying it in development. The migration creates the table, grants, and ownership policies.

## Auth settings and email links

- In Supabase Auth, enable email/password and turn off **Confirm email** so new users can sign in immediately with their password. For the local Supabase CLI stack, set `enable_confirmations = false` under `[auth.email]` in `supabase/config.toml`. Set the minimum password length to 8 or keep a stricter project rule.
- Set the Site URL to your deployed site. Add the exact local and deployed `/auth/confirm` and `/auth/reset` pages to Redirect URLs. For example, use `http://localhost:5173/auth/confirm` and `http://localhost:5173/auth/reset`.
- Password reset links and confirmation links requested by existing accounts use PKCE with the default templates. Open the email link in the browser that requested it. FastAPI uses a short-lived HttpOnly verifier cookie to exchange the one-time code after the user selects Continue.
- If you've configured custom SMTP, you can alternatively customize **Confirm signup** and **Reset password** to send a one-time credential in the fragment. Both templates can use this form because FastAPI supplies the appropriate callback.

  ```html
  <a href="{{ .RedirectTo }}#token_hash={{ .TokenHash }}">Continue in EV Insight</a>
  ```

  In both flows the browser removes the link credential from the address bar and asks for confirmation before FastAPI processes it. Confirmation ends at sign-in. Recovery grants access only to the password reset endpoint and then requires a fresh sign-in.
- Use local Mailpit or authorized hosted test addresses to check signup and reset. Configure [custom SMTP](https://supabase.com/docs/guides/auth/auth-smtp) for public signups.

## Deployment and checks

Serve the React site and FastAPI routes under the same HTTPS origin. Forward `/api/*` and `/health*` to FastAPI before the SPA fallback and set `APP_ENV=production` and `APP_ORIGIN` accordingly. Leave `VITE_API_BASE_URL=same-origin`. The browser uses host-only HttpOnly cookies and sends an app header on state-changing requests. FastAPI checks the exact origin and the header. Supabase Auth verifies access tokens and Postgres enforces report ownership on reads and deletions.

Create two test accounts and sign in with their passwords immediately after signup. Each can save, reopen after refresh, and delete their own reports. Trying another account's saved-report address should show a report-not-found error. The Quick Assessment and single-prediction API routes remain available for calculation-only calls, and CSV prediction retains its existing contract.

Reports save validated assessment inputs and the backend output. The new table does not store passwords, session tokens, upload contents, or model files. Deleted users' reports are deleted through the foreign key.
