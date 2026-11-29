# Agent Instructions — Yunnan Tasty Garden

## Purpose and source of truth

This repository contains the Yunnan Tasty Garden customer pickup-ordering app,
staff order management, and Supabase database/Edge Function implementation.
Before making a change, read the relevant code, tests, and current product
documents. Use these sources in order:

1. The specific task and explicit decisions from the project owner.
2. Approved documents in `design/`, especially `VISION.md`,
   `CAPABILITIES.md`, `INTEGRATIONS.md`, `THREAT_MODEL.md`,
   `ARCHITECTURE.md`, and `STORIES.md`.
3. Existing implementation, tests, `README.md`, and `docs/testing.md` for
   established behavior and commands.

The design documents describe requirements and some unresolved decisions; they
do not prove that a requirement is implemented. Conversely, existing code is
not automatically approval to expand product scope. When sources conflict or a
decision needed for safe implementation is missing, explain the conflict and
ask the owner rather than inventing a requirement or silently changing scope.

## Project scope and product invariants

- This is a pickup-ordering experience for **Yunnan Tasty Garden**. Customers
  browse the active menu, configure only item-specific options, build a cart,
  choose ASAP or scheduled pickup, submit contact details, and receive a
  confirmation only after successful persistence.
- Staff sign in to view orders and update their status. Admin menu management
  is a separately protected capability; do not grant staff menu-edit access.
- No online payment, delivery, Square POS transmission, customer
  email/text notifications, customer order-status lookup, multiple staff
  roles, or AI recommendations are in the initial scope. Do not add or imply
  these features without explicit owner approval.
- Supabase is the selected persistence/backend provider. Follow the existing
  trusted server-side order-submission and database authorization boundaries.
  Never treat browser input, cart totals, prices, menu options, or identity as
  authoritative.
- Pickup rules currently include 15-minute scheduled slots, at least 30
  minutes' notice, a maximum of 8 orders per scheduled slot, and daily
  11:00 a.m.–9:30 p.m. hours. Final cutoff behavior, ASAP capacity, and
  production timezone decisions are not to be guessed; consult current code
  and approved decisions before changing them.
- Menu fixtures and third-party business details may be synthetic or
  unverified. Never present sample content as verified restaurant information.

## Implementation practices

- Keep changes focused on the requested task and the applicable approved
  story's acceptance criteria. Do not add unrelated dependencies, services,
  endpoints, runtime assumptions, or deferred features.
- Follow the existing TypeScript, React, Vite, Vitest, Playwright, and
  Supabase conventions. Prefer small, well-typed changes and keep tests beside
  the behavior they cover.
- Preserve the existing separation between UI, domain/data-access modules,
  Supabase operations, and trusted database/Edge Function enforcement.
  Client-side validation improves usability but never replaces server-side
  validation or authorization.
- Treat menu text, customer notes, and all other externally supplied values as
  untrusted. Render as text; do not inject/evaluate HTML. Avoid exposing
  customer/order data in diagnostics, logs, URLs, or error messages.
- Never put service-role keys, database credentials, or other privileged
  secrets in source, fixtures, browser storage, `VITE_` variables, or
  client-delivered assets. Public Supabase URL/anon configuration is not a
  privileged secret. Use synthetic data only in tests.
- Preserve idempotency, authoritative price/option checks, scheduled-slot
  atomic capacity enforcement, and protection against duplicate/abusive
  submissions. Do not block customers solely because they share an IP.
- Keep interfaces responsive and accessible: semantic HTML, labels, keyboard
  operation, visible focus, meaningful status/error feedback, and reduced
  motion where applicable. Follow the warm, editorial design guidance in
  `design/CAPABILITIES.md`; do not turn the experience into a generic admin
  dashboard or fabricate approved design tokens.
- Do not modify generated output, dependencies, lockfiles, database state, or
  unrelated user changes unless required by the task. Never reset or discard
  work you did not create.

## Workflow and project status

- The approved implementation plan is in `design/STORIES.md`; dependencies
  and waves are in `design/CRITICAL_PATH.md`; the current tracker is
  `design/PROGRESS.md`.
- At the time these instructions were written, Stories 1–6 are marked done,
  Checkpoint 1 After Story 6 requires developer review, and Stories 6.1 and 7
  are todo. **Do not start Story 6.1 or Story 7 until the checkpoint review
  gate is explicitly satisfied.** Re-read the tracker and checkpoint before
  implementation; status may have changed.
- Before implementing a story, verify its existence, status, prerequisites,
  wave entry, and any applicable owner-approved gates. Keep work within one
  story unless explicitly asked otherwise. Do not change the authoritative
  story plan or tracker scope without owner approval.
- For changes to a design document or a recorded derived output, consult
  `.ai-metrics/FILE_DEPENDENCIES.md`; identify affected documents and get
  separate approval before changing each related file. Keep the manifest
  consistent with approved dependency changes.
- Follow the repository's existing branch, progress, and AI-metrics
  conventions when performing story work. Do not invent timestamps, estimates,
  approvals, test results, or Git operations. Report only checks actually run.
- Do not commit or push unless the owner explicitly authorizes the exact
  repository, branch, remote, and file scope. Never force-push or rewrite
  history without separate explicit authorization.

## Validation

Read `docs/testing.md` before selecting checks. Common commands:

- `npm run test:unit` — unit/component tests.
- `npm run test:db` — Supabase database tests; local Supabase must be running.
- `npm run test:order-capacity` — concurrent scheduled-slot capacity check.
- `npm run lint` — ESLint.
- `npm run typecheck` — TypeScript checks.
- `npm run build` — type checks and production build.
- `npm run test:e2e` — Playwright tests when present.
- `npm test` — unit, database, and capacity suites; requires the documented
  local database setup.

Run checks appropriate to the change and available environment. If a check is
not run or cannot run, say so and give the reason; never report an unrun check
as passing. For UI work, include relevant responsive and keyboard/accessibility
verification where feasible. For security-sensitive or order-flow work, add or
run relevant negative tests, including unauthorized access, tampered data,
duplicate submissions, failed persistence, and capacity races as applicable.

## Completion response

Summarize what changed, name the important files, and list validation commands
with their actual outcomes. Call out unresolved decisions, deviations from the
approved plan, or blocked checks. Do not claim production readiness, verified
business/menu details, or security guarantees beyond evidence in the code and
tests.
