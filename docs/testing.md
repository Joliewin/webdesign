# Local development and test procedure

## Requirements

- Install a supported Node.js LTS release and npm.
- Install dependencies with `npm ci` so the committed lockfile is honored.
- Install Docker Desktop with the WSL 2 backend and make sure it is running.
- Start local Supabase services with `npm run db:start` before database integration tests.
- If PowerShell cannot find Docker after a per-user install, restart the terminal. In this session, Docker is at `%LOCALAPPDATA%\\Programs\\DockerDesktop\\resources\\bin`; temporarily prepend that folder to `PATH` before running the Supabase CLI.

## Repeatable checks

- `npm test` runs unit tests, Supabase database integration/security tests, and a concurrent scheduled-slot capacity test against the local Data API.
- `npm run test:unit` runs the unit/component suite without starting the database.
- `npm run test:db` runs SQL policy tests against the local Supabase database.
- `npm run test:order-capacity` concurrently submits synthetic scheduled orders and verifies that only eight are accepted.
- `npm run test:submit-order` verifies the local `submit-order` Edge Function and its idempotent retry; start it with `npx supabase functions serve submit-order` first.
- `npm run test:order-browser` runs the checkout through Chromium against local Supabase; it starts a temporary Vite server and requires local Supabase plus the served Edge Function.
- `npm run test:staff-browser` provisions and removes a synthetic local staff account and order while verifying sign-in, RLS-protected order display, status persistence, and revisit. It requires local Supabase and the served `submit-order` Edge Function.
- `npm run test:coverage` runs unit/component tests with V8 coverage and writes an HTML report.
- `npm run lint` runs ESLint.
- `npm run typecheck` runs TypeScript project checks.
- `npm run build` performs type checks and creates the production build.
- `npm run test:e2e` runs Playwright browser tests when present.
- `npm run dev` starts the local application for manual Chromium verification.
- `npm run db:reset` reapplies migrations and visibly labeled synthetic, unverified menu fixtures; `npm run db:stop` stops local services.
- The customer menu reads active rows from the local Supabase Data API. Set `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` in an untracked `.env.local` using the local project's URL and publishable/anon key. These are public client settings; never put a service-role/secret key in a `VITE_` variable. The app shows a generic unavailable state when settings or the service are missing.
- Menu API requests require HTTPS except for loopback HTTP during local development.

Tests should substitute conceptual backend operations at their boundaries; this
foundation does not prescribe endpoint paths, schemas, or a production API.

Security-oriented tests should cover inert rendering of untrusted menu/notes
content, absence of privileged secrets in built assets and URLs, and sanitized
user-facing errors/logging. Use synthetic test values only; never include real
credentials or customer data in fixtures.
