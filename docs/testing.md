# Local development and test procedure

## Requirements

- Install a supported Node.js LTS release and npm.
- Install dependencies with `npm ci` so the committed lockfile is honored.

## Repeatable checks

- `npm test` runs unit and integration tests once.
- `npm run test:coverage` runs the same suite with V8 coverage and writes an HTML report.
- `npm run lint` runs ESLint.
- `npm run typecheck` runs TypeScript project checks.
- `npm run build` performs type checks and creates the production build.
- `npm run test:e2e` runs Playwright browser tests when present.
- `npm run dev` starts the local application for manual Chromium verification.

Tests should substitute conceptual backend operations at their boundaries; this
foundation does not prescribe endpoint paths, schemas, or a production API.

Security-oriented tests should cover inert rendering of untrusted menu/notes
content, absence of privileged secrets in built assets and URLs, and sanitized
user-facing errors/logging. Use synthetic test values only; never include real
credentials or customer data in fixtures.
