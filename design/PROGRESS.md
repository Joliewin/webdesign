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
| 6 | Staff Order Management | in_progress |
| — | **CHECKPOINT** — Walking-Skeleton Checkpoint After Story 6 | — |

### Admin Menu Management

| # | Title | Status |
|---|---|---|
| 7 | Admin Menu Management | todo |

The walking-skeleton checkpoint requires developer review before Story 7 begins.

## Rolling Status

- Stories complete: 5 / 7
- Current phase: Staff Order Management
- Next story: Story 6
- Blocked stories: none
- Last checkpoint approval: none

## Notes on Plan Revisions

No plan revisions are recorded in this tracker. Record future changes with their rationale and actual date when known.

Story 1 acceptance criteria and applicable test/lint/type-check/coverage checks passed on `story-1-test-infrastructure` and were merged to local `dev`. No push was authorized. Build and browser checks were not applicable before the application shell existed.

Story 2 automated checks passed and it was merged to local `dev`. Follow-up desktop/mobile visual review found small copper overline text at 3.17:1 contrast on cream. With developer authorization, the overline was darkened to `#9b441f` (5.96:1 on cream); visual recheck confirmed improved legibility and intact layout. Lint, typecheck, build, and 11 unit tests passed for the correction; merged to local `dev` on `story-2-contrast-review`. Its AI active-time record has a gap noted in `.ai-metrics/story-2.jsonl`, so total time remains unavailable. No push was authorized.

Story 3 implementation and access-model review are complete on `story-3-supabase-data-and-access-foundation`. Local Supabase migration, synthetic seed, and 16 pgTAP access/snapshot tests passed; 11 unit tests, coverage, lint, typecheck, build, client-asset secret scan, 2 Playwright tests, and database lint passed. The developer approved the schema/access model. No cloud project was used and no push was authorized.

Story 4 Customer Menu is complete on `story-4-customer-menu`, created from local `dev`. The active-menu integration and synthetic-data warning are implemented; loading, empty, and generic retryable error states are covered. Unit/coverage, lint, typecheck, build/client-security, 16 pgTAP, 2 Chromium e2e, and DB lint checks passed. Desktop and mobile Chromium visual review showed menu items/options/price display without overflow; synthetic fixture content is prominently marked unverified. No push was authorized.

Story 5 Cart and Pickup Order Submission is complete on `story-5-cart-and-pickup-order-submission`, created from local `dev`; independent human estimate 16.0 hours recorded before implementation. It implements cart/checkout, trusted Edge Function submission, authoritative price/options validation and snapshots, idempotent retries, scheduled pickup validation and atomic eight-order capacity enforcement. Applicable unit, coverage, lint, typecheck, build/client-security, 36 pgTAP, concurrent capacity, Edge Function retry/error mapping, Chromium checkout, existing 2-test Playwright e2e, and DB lint checks passed. Synthetic menu fixtures remain explicitly unverified. No numerical ASAP cap or shared-IP blocking limit was added; abuse thresholds remain unresolved. No push was authorized.

Story 6 Staff Order Management is now in progress. Story 7 remains untouched; stop for the walking-skeleton checkpoint after Story 6.

## Cross-Check

All seven approved stories appear once with their current statuses. The checkpoint follows Story 6, and the rolling status reflects the tracker. No tracker-to-story discrepancy is identified.
