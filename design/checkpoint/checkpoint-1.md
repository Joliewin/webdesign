# Walking-Skeleton Checkpoint After Story 6

## Status: approved by developer — 2026-11-28

Stories 1–6 are marked done in the story rows and work records. Story 6 is merged into local `dev`. The developer approved this checkpoint on 2026-11-28, clearing the review gate before Story 6.1. The developer subsequently reported completing interactive browser-console inspection. Its findings were not provided for this record. Production-readiness decisions remain open and are not represented as resolved or production-ready.

## Findings

1. **Server-side order abuse protection:** The developer approved a limit of three accepted orders per normalized phone number in ten minutes. A local migration and Edge Function error mapping now enforce that limit, with same-key retries preserved and no IP-based block. Concurrent limit, normalization, retry and shared-IP tests passed. Phone numbers can be rotated, so this is a baseline rather than comprehensive abuse prevention.
2. **Progress summary was stale at the initial review.** It has since been revised and separately approved; see the workflow checkpoint for the current tracker state.
3. **Fresh end-to-end verification:** local synthetic customer and staff flows, simulated submission failure/retry, abuse/shared-IP, capacity, and database access/validation checks passed as recorded below. The developer reports completing interactive browser-console inspection; specific findings were not supplied. The browser test's single warning was the expected 503 from its deliberate failure simulation; no uncaught page errors or selected sensitive values were reported.
4. **Production readiness remains open.** Monitoring owner, method, provider and configuration; hosting and environment; Supabase production plan; backup and recovery; secure production transport; verified menu data; and browser/accessibility targets still need decisions. Monitoring and recovery are not evidenced as implemented. The workflow record documents implementation decisions for Las Vegas time, the 9:30 p.m. scheduled cutoff, no initial numerical ASAP cap, and order snapshots; older design documents still describe those as undecided.

## Checks performed

| Check | Result |
|---|---|
| `npm test` | Passed: 44 unit tests, 39 database tests, and concurrent capacity (8 accepted, 4 rejected). |
| `npm run test:coverage` | Passed: 44 tests; 84.21% statements, 81.6% branches, 86.84% functions, and 85.41% lines. The configured minimum is 80% for each category. |
| `npm run lint`, `npm run typecheck` | Passed. |
| `npm run test:client-security` | Passed scanner tests and build; recursively scanned three output files for privileged key patterns, service-role JWTs, secret-bearing URLs, and configured known secrets. This cannot prove that all secret leakage is absent. |
| Browser flows | Latest `npm run test:e2e:full` passed shell, synthetic customer, and staff flows. The customer flow passed simulated HTTP 503 (no confirmation) and subsequent successful retry; the browser reported the expected 503 console error. Staff sign-in/status/revisit reported zero console warnings/errors. Both reported no uncaught page errors or selected sensitive values in diagnostics/current URL. A previous combined-run staff navigation timed out; its cause remains unverified. |
| Local Docker | Available for the latest database and concurrency checks. |

## Structure and component health

Relevant implementation includes `src/App.tsx`, `src/CustomerOrder.tsx`, `src/StaffOrders.tsx`, data-access modules in `src/integrations/supabase/`, the trusted function in `supabase/functions/submit-order/`, and database migrations and tests in `supabase/`. This broadly follows the approved customer/staff → data boundary → trusted operation/database structure. Component and staff data-boundary tests exist. The staff order query loads all orders without pagination, a potential growth concern rather than a violation of a specified pagination contract.

## Metrics

`design/AI_METRICS.md` records six completed stories. For five stories with reconstructable active time, it reports 51.0 estimated human hours and 2.2 AI active hours, or 23.2× leverage. Story 2 is excluded because its active-time log has a gap. Recorded leverage ranges from 12.5× for Story 3 to 50.0× for Story 1, subject to rounded times and the small sample. Provider token usage is unavailable.

## Follow-up verification

- Docker Desktop started and responded. The local database became available without a reset.
- A fresh `npm test` passed: 33 unit tests, 36 database tests, and the concurrent-capacity test (8 accepted and 4 rejected).
- Initial Edge and browser attempts failed with HTTP 503 before the local function runtime was ready. After it was restarted, the Edge submission/retry test, customer order browser test, and staff login/order/status persistence browser test passed. No application code was changed.
- After the approved abuse-control change, `npm test` passed (33 unit tests, 36 database tests, and 8 accepted / 4 rejected capacity requests). `npm run test:order-abuse` passed the concurrent phone limit, number normalization, retry, and shared-IP checks. Coverage, lint, typecheck, build/client-security, two Playwright shell tests, Edge submission, customer and staff browser scripts, and local database lint passed. The first abuse-test attempt failed while the Edge runtime was restarting; the subsequent attempt passed.
- Latest follow-up: `npm test` passed 44 unit tests, 36 database tests, and the capacity race; `npm run test:order-abuse` passed. The database tests cover anonymous/non-staff access and item/option/price manipulation. A simulated browser-side 503 confirmed no success message before a successful retry; it did not simulate an actual database persistence failure. An accidental overlap between Node and Vitest test discovery caused one run to fail; excluding the Node-only test fixed the subsequent run.
- A transaction-scoped synthetic database trigger caused an order-item insert to fail. Three pgTAP assertions passed: no successful confirmation response, no persisted order, and no idempotency record. The trigger and test data were rolled back. The browser-side 503 test is separate; the database failure was not exercised end to end through the browser. A menu error test was isolated from local environment configuration after a failed suite run.
- Reviewed screenshots from the scripted desktop checkout and mobile staff flows: the synthetic-data notice, submission-failure message, staff order, and inert script-like note were visible. This screenshot review does not replace interactive manual execution of all negative scenarios.

## Checklist for checkpoint approval

- [x] Approve and implement server-side abuse controls; test same-key retries, concurrent enforcement, and legitimate customers sharing an IP.
- [x] Review remaining scenarios against the automated browser/API/database evidence recorded above. The developer subsequently reported completing interactive browser-console inspection; its findings were not supplied.
- [x] Rerun applicable automated checks after changes and record results.
- [x] Review outstanding production-readiness decisions as open/non-blocking for Story 6.1. No release tag was created; production readiness is not approved by this checkpoint.
- [x] Present the review and obtain developer approval before Story 6.1.

Production-readiness items are not automatically blockers for Story 6.1; applicable controls must be addressed before production.

Unpaginated staff-order loading remains a risk, not an established checkpoint blocker. Approval clears the checkpoint gate only; it does not resolve production-readiness decisions or authorize implementation beyond the approved story plan.

## Review scope

Reviewed the approved story boundary and architecture documents, workflow and dependency records, progress and metrics, relevant implementation and test artifacts, and Git state. `README.md` could not be read by the file reader because it was identified as binary. This report does not change the authoritative plan or tracker.
