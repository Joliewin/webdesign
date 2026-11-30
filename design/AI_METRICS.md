# Yunnan Tasty Garden — AI Productivity Metrics

Per-story comparison of an independent human-effort estimate with the AI's active elapsed work time. This record is derived from `design/STORIES.md`; update it as stories are completed. Raw event logs are committed under `.ai-metrics/`.

## How to Read This Record

- **`est_human_hours`**: independent estimate, in hours, for a mid-to-senior engineer to implement the approved story, add its tests, and perform local verification. Excludes design, meetings, and review. Consider scope, component/data integration complexity, novelty, and debugging as applicable; keep the estimate framework-neutral without fixed hour anchors. Record it before work starts and never revise it. Explain significant variance in notes.
- **`ai_wall_hours`**: active elapsed time from story work start through completion, including retries and revisions but excluding documented intervals paused while awaiting the user or an external decision.
- **`leverage`**: `est_human_hours / ai_wall_hours`; above 1 means the recorded AI active time is lower than the estimate, below 1 means it is higher. Leave unavailable when either input is unavailable or `ai_wall_hours` is zero.
- **`Model(s)` and token usage**: record actual provider-reported model and token data when available. Do not infer usage. Use `null` for unavailable counts and retain provider-specific token categories under `other`.
- **`notes`**: explain factors that materially affected the estimate or actual elapsed time.

Time values are recorded in decimal hours to one decimal place. Timestamps use ISO 8601 UTC. A story starts when implementation work actually begins—not when a branch is created—and completes when its approved acceptance criteria and applicable, project-confirmed checks are satisfied. No unconfirmed quality gate is implied here. Missing timestamps or check results are unknown; do not invent them or claim an unrun check passed.

## Per-Story Event Logs

Append one JSON object per line to `.ai-metrics/story-{n}.jsonl`, replacing `{n}` with the story number. Commit these raw logs. Do not record events for work that did not occur.

Supported events:

- `start`: actual start of story work.
- `pause`: work stops while waiting on the user or an external decision.
- `resume`: active work resumes after a pause.
- `complete`: story work reaches its applicable completion criteria.
- `usage`: provider-reported usage for a model response, only when that data is available.

Example event shapes (illustrative schema only; not actual project activity):

```json
{"event":"start","ts":"<ISO-8601 UTC timestamp>","story":1}
{"event":"pause","ts":"<ISO-8601 UTC timestamp>","story":1,"reason":"<waiting on user or external decision>"}
{"event":"resume","ts":"<ISO-8601 UTC timestamp>","story":1}
{"event":"usage","ts":"<ISO-8601 UTC timestamp>","story":1,"provider":"<provider>","model":"<model>","tokens":{"input":null,"output":null,"cache_create":null,"cache_read":null,"other":{},"reported_total":null}}
{"event":"complete","ts":"<ISO-8601 UTC timestamp>","story":1}
```

Use actual provider values where available; unavailable token counts remain `null`. Record a separate usage event per model response when usage is available, retaining provider and model identity; for multiple models, retain separate events and aggregate separately. Compute active elapsed time from start/resume through pause/complete intervals, excluding documented paused time. If an interval cannot be reconstructed, flag the missing data rather than inventing it.

## Per-Story Record

Add actual values after each story is complete. Before implementation starts, record that story's human estimate in its row; do not fill estimates or actuals retroactively from assumptions.

| Story | Title | Model(s) | Input tokens | Output tokens | Cache create | Cache read | Other tokens | Reported total | est_human_hours | ai_wall_hours | Leverage | Notes |
|---|---|---|---:|---:|---:|---:|---|---:|---:|---:|---:|---|
| 1 | Test Infrastructure | — | — | — | — | — | — | — | 5.0 | 0.1 | 50.0 | Independent estimate: moderate setup plus repeatable unit/integration and coverage workflow, backend-operation substitutes, assertion examples, and security-oriented test boundaries; excludes design/review. Provider-reported usage unavailable. |
| 2 | Application Shell | — | — | — | — | — | — | — | 6.0 | — | — | Independent estimate: shell layout/navigation, responsive behavior and visual-system foundations, interaction/accessibility details, and component/integration tests; excludes design/review. Follow-up visual review/correction completed; a resumed interval's start timestamp was missed; see `.ai-metrics/story-2.jsonl`; total active time and leverage are unavailable. Provider-reported usage unavailable. |
| 3 | Supabase Data and Access Foundation | — | — | — | — | — | — | — | 10.0 | 0.8 | 12.5 | Independent estimate: schema and migrations for menu, snapshot order records, staff access, RLS policies, trusted-operation boundary, and local Supabase integration/security tests; excludes design/review. Active work rounds to 0.8 hours across the start/resume intervals; user-review pause excluded. Provider-reported usage unavailable. |
| 4 | Customer Menu | — | — | — | — | — | — | — | 8.0 | 0.3 | 26.7 | Independent estimate: customer menu presentation, active-data integration boundary, loading/empty/error states, accessible navigation, safe untrusted-content rendering, and focused tests; excludes design/review. Active work rounds to 0.3 hours. Provider-reported usage unavailable. |
| 5 | Cart and Pickup Order Submission | — | — | — | — | — | — | — | 16.0 | 0.6 | 26.7 | Independent estimate: cart and checkout UI, trusted Edge Function validation, order persistence/snapshots, duplicate and abuse boundaries, atomic scheduled-slot capacity enforcement, and extensive negative/concurrency tests; excludes design/review. Completed after 0.6 active hours. Idempotency and scheduled-slot capacity are enforced; no shared-IP limit or numerical ASAP cap was introduced. Provider-reported usage unavailable. |
| 6 | Staff Order Management | — | — | — | — | — | — | — | 12.0 | 0.4 | 30.0 | Independent estimate: private staff login/session handling, staff-only order reads, status-only updates, accessible loading/empty/error states, integration and database authorization tests; excludes design and review. Supabase JS SDK approved for its standard persisted-session and refresh behavior. Completed after 0.4 active hours. Provider-reported usage unavailable. |
| 6.1 | Customer UI Design Refinement | — | — | — | — | — | — | — | 16.0 | — | — | Independent estimate: substantial customer-facing home, story, menu presentation, shared navigation/footer, responsive interactions, and visual/accessibility refinement while preserving existing menu, checkout, and staff behavior; includes focused component/integration and browser verification, excludes design/review. A later interruption left an active-time gap; provider-reported usage unavailable. |
| 6.2 | Full Menu from Workbook | — | — | — | — | — | — | — | 14.0 | 0.12 | 116.7 | Independent estimate: faithful import of 189 bilingual menu rows, categories, prices, and listed option labels into Supabase; mapping validation and representative plus ordering/database/browser regression coverage; excludes design/review. Option selection is optional with no hard cardinality rules per owner. Completed after 0.12 active hours. Provider-reported usage unavailable. |
| 6.3 | Preview Comparison and Frontend Alignment | — | — | — | — | — | — | — | 18.0 | 0.4 | 45.0 | Independent estimate: desktop/mobile comparison and report, responsive home, favorites and location sections, floating ordering access, and regression checks; excludes design/review. Existing frontend and verification infrastructure reduced implementation effort. Provider-reported usage unavailable. |
| 6.4 | Mobile Menu and Navigation Refinement | — | — | — | — | — | — | — | 6.0 | 0.3 | 20.0 | Independent estimate: mobile category layout and scrolling, accessible header disclosure, paired mobile actions, and component/browser tests and narrow-screen keyboard verification; excludes design and review. Reused existing category links, styles, and local test infrastructure. Provider-reported usage unavailable. |
| 6.5 | Hero Order Now Navigation | — | — | — | — | — | — | — | — | — | — | Not started. Record an independent estimate before implementation; no actual time or usage yet. |
| 6.6 | Rules-Based AI Decides FAQ and Menu Helper | — | — | — | — | — | — | — | — | — | — | Not started. No AI model is deployed or called in this story. Record an independent estimate before implementation; no actual time or usage yet. |
| 7 | Admin Menu Management | — | — | — | — | — | — | — | — | — | — | — |

## Rolling Summary

Update after each completed story using recorded data. Overall leverage is total recorded human-estimate hours divided by total recorded AI active hours for the same completed stories, only when the required values are complete and the denominator is nonzero. Token totals by type and model must identify missing or partial usage; do not treat unavailable values as zero. Compare best/worst leverage only where valid values exist.

- Stories completed: 10 / 13
- Total `est_human_hours` for completed stories with known active time: 89.0
- Total `ai_wall_hours` for those stories: 3.0
- Overall leverage: 29.7
- Token totals by type: not yet available
- Usage by model: not yet available
- Best story (highest leverage): Story 6.2 (116.7)
- Worst story (lowest leverage): Story 3 (12.5)

## Cross-Check and Gaps

The thirteen rows match the planned story numbers and titles. Stories 1–6 and 6.1–6.4 are complete; Stories 6.5, 6.6, and 7 have not started. Stories 2 and 6.1 have active-time gaps, so their totals and leverage remain unavailable and they are excluded from numeric aggregates; totals include Stories 1, 3, 4, 5, 6, 6.2, 6.3, and 6.4. Story 3's active elapsed time excludes its documented pause. Provider-reported token usage was unavailable. Raw logs are in `.ai-metrics/story-{1,2,3,4,5,6,6.1,6.2,6.3,6.4}.jsonl`; no usage is inferred.
