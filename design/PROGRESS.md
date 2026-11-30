# Yunnan Tasty Garden — Progress

Story-by-story implementation status. Update this tracker as work progresses; keep the detailed scope in `design/STORIES.md`.

**Status legend:** `todo` · `in_progress` · `in_review` · `done` · `blocked`

### Test Infrastructure

| # | Title | Status |
|---|---|---|
| 1 | Test Infrastructure | done |

### Walking Skeleton

| # | Title | Status |
|---|---|---|
| 2 | Application Shell | done |
| 3 | Supabase Data and Access Foundation | done |
| 4 | Customer Menu | done |
| 5 | Cart and Pickup Order Submission | done |
| 6 | Staff Order Management | done |
| — | **CHECKPOINT** — Checkpoint 1 After Story 6 | — |

### Customer UI Design Refinement

| # | Title | Status |
|---|---|---|
| 6.1 | Customer UI Design Refinement | done |

### Full Menu from Workbook

| # | Title | Status |
|---|---|---|
| 6.2 | Full Menu from Workbook | done |

### Preview Comparison and Frontend Alignment

| # | Title | Status |
|---|---|---|
| 6.3 | Preview Comparison and Frontend Alignment | done |

### Mobile Menu and Navigation Refinement

| # | Title | Status |
|---|---|---|
| 6.4 | Mobile Menu and Navigation Refinement | done |

| — | **CHECKPOINT** — Checkpoint 2 After Story 6.4 | — |

### Hero Order Now Navigation

| # | Title | Status |
|---|---|---|
| 6.5 | Hero Order Now Navigation | todo |

### Rules-Based AI Decides FAQ and Menu Helper

| # | Title | Status |
|---|---|---|
| 6.6 | Rules-Based AI Decides FAQ and Menu Helper | todo |

### Admin Menu Management

| # | Title | Status |
|---|---|---|
| 7 | Admin Menu Management | todo |

Checkpoint 1 was approved by the developer on 2026-11-28. Checkpoint 2 follows Story 6.4 and requires developer review before Story 6.5.

## Rolling Status

- Stories complete: 10 / 13
- Current phase: Checkpoint 2 review after Story 6.4; Story 6.4 is merged to `dev`
- Next story in plan: Story 6.5, after Checkpoint 2 review
- Blocked stories: none
- Last checkpoint approval: Checkpoint 1 approved by developer on 2026-11-28

## Notes on Plan Revisions

Added Stories 6.2 — Full Menu from Workbook and 6.3 — Preview Comparison and Frontend Alignment after Story 6.1 and before Story 7. Existing story statuses and implementation notes were preserved.

Added Story 6.4 — Mobile Menu and Navigation Refinement after Story 6.3, followed by Checkpoint 2, then Stories 6.5 — Hero Order Now Navigation and 6.6 — Rules-Based AI Decides FAQ and Menu Helper before Story 7.

Story 1 acceptance criteria and applicable test/lint/type-check/coverage checks passed on `story-1-test-infrastructure` and were merged to local `dev`. No push was authorized. Build and browser checks were not applicable before the application shell existed.

Story 2 automated checks passed and it was merged to local `dev`. Follow-up desktop/mobile visual review found small copper overline text at 3.17:1 contrast on cream. With developer authorization, the overline was darkened to `#9b441f` (5.96:1 on cream); visual recheck confirmed improved legibility and intact layout. Lint, typecheck, build, and 11 unit tests passed for the correction; merged to local `dev` on `story-2-contrast-review`. Its AI active-time record has a gap noted in `.ai-metrics/story-2.jsonl`, so total time remains unavailable. No push was authorized.

Story 3 implementation and access-model review are complete on `story-3-supabase-data-and-access-foundation`. Local Supabase migration, synthetic seed, and 16 pgTAP access/snapshot tests passed; 11 unit tests, coverage, lint, typecheck, build, client-asset secret scan, 2 Playwright tests, and database lint passed. The developer approved the schema/access model. No cloud project was used and no push was authorized.

Story 4 Customer Menu is complete on `story-4-customer-menu`, created from local `dev`. The active-menu integration and synthetic-data warning are implemented; loading, empty, and generic retryable error states are covered. Unit/coverage, lint, typecheck, build/client-security, 16 pgTAP, 2 Chromium e2e, and DB lint checks passed. Desktop and mobile Chromium visual review showed menu items/options/price display without overflow; synthetic fixture content is prominently marked unverified. No push was authorized.

Story 5 Cart and Pickup Order Submission is complete on `story-5-cart-and-pickup-order-submission`, created from local `dev`; independent human estimate 16.0 hours recorded before implementation. It implements cart/checkout, trusted Edge Function submission, authoritative price/options validation and snapshots, idempotent retries, scheduled pickup validation and atomic eight-order capacity enforcement. Applicable unit, coverage, lint, typecheck, build/client-security, 36 pgTAP, concurrent capacity, Edge Function retry/error mapping, Chromium checkout, existing 2-test Playwright e2e, and DB lint checks passed. Synthetic menu fixtures remain explicitly unverified. No numerical ASAP cap or shared-IP blocking limit was added; abuse thresholds remain unresolved. No push was authorized.

Story 6 Staff Order Management is complete on `story-6-staff-order-management`, created from local `dev`; the Supabase JS SDK was selected for its standard persisted session and refresh handling. The private staff view authenticates with Supabase Auth, checks the staff allowlist, reads order/customer/item snapshots under RLS, and persists only status changes. Unit tests cover anonymous, non-allowlisted, login failure, empty/error states, inert hostile content, status success/failure, and sanitized diagnostics. All applicable gates passed: 33 unit/component tests, coverage, lint, typecheck, build/client-security, 36 pgTAP authorization/submission tests, concurrent capacity, Edge Function integration, customer and staff Chromium flows, 2 Playwright shell tests, and DB lint. Actual local synthetic staff login, order visibility, status persistence after revisit, and desktop/mobile layouts were verified. No cloud project or push. Story 7 remains untouched. The walking-skeleton checkpoint is reached; stop for developer review before Story 7.

## Cross-Check

All thirteen planned stories appear once with their current statuses. Checkpoint 1 follows Story 6; Checkpoint 2 follows Story 6.4 and precedes Story 6.5. Stories 6.5, 6.6, and 7 remain `todo`.

Story 6.1 was implemented and verified on `story-6.1-customer-ui-design-refinement`. Desktop and mobile Chromium screenshots were compared with the preview for home, story, and menu; unavailable reference photography was replaced with other approved stock imagery. Checks passed: 48 unit/component tests, 39 pgTAP tests, scheduled capacity, abuse/shared-IP, Edge submission and retry, 5 Playwright tests, local customer and staff browser flows, coverage, lint, typecheck, build/client-asset scan, and local database lint. The current `dev` history contains merge commit `f202e72` for Story 6.1 and the subsequent story plan.

Story 6.3 aligned the home hero, navigation, Favorites, Visit Us, and floating ordering action. The [comparison report](preview/build/story-6.3-comparison.md) records the desktop/mobile observations, remaining differences, and verified customer and staff flows.

Story 6.4 keeps the mobile category dropdown within the viewport, overlays the hamburger navigation without shifting the hero, and places equal-width AI Decides and View Full Menu buttons side by side without the mobile arrow. Mobile touch, keyboard, and visual checks passed, along with 52 unit/component tests, 48 database assertions, the concurrency check, 13 Playwright tests, local checkout/staff flows, coverage, lint, typecheck, build, and the client-asset scan. Checkpoint 2 follows Story 6.4 and is pending developer review before Story 6.5.
