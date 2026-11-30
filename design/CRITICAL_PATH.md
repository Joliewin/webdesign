# Critical Path & Parallel Waves — Yunnan Tasty Garden

## Dependency Graph

Edges extracted from each story's `Depends on`; reciprocation is checked against the prerequisite's `Enables`:

```text
Story 1 → Story 2
Story 2 → Story 3
Story 3 → Story 4
Story 3 → Story 5
Story 3 → Story 7
Story 4 → Story 5
Story 4 → Story 7
Story 5 → Story 6
Story 6 → Story 6.1
Story 6.1 → Story 6.2
Story 6.1 → Story 7
Story 6.2 → Story 6.3
Story 6.3 → Story 6.4
Story 6.4 → Story 6.5
Story 6.5 → Story 7
Story 6.5 → Story 6.6
```

Every listed edge is reciprocal. Checkpoints 1 and 2 are review gates, not graph nodes.

## Critical Path

There are two tied structurally longest paths, each containing twelve stories:

- Stories 1 → 2 → 3 → 4 → 5 → 6 → 6.1 → 6.2 → 6.3 → 6.4 → 6.5 → 7
- Stories 1 → 2 → 3 → 4 → 5 → 6 → 6.1 → 6.2 → 6.3 → 6.4 → 6.5 → 6.6

These paths cover all stories except that each ends at a different terminal story. Complexity labels are ordinal; no duration or numeric weighting is inferred.

| Order | Story | Complexity | Cumulative |
|---|---|---|---|
| 1 | Story 1 — Test Infrastructure | M | M |
| 2 | Story 2 — Application Shell | M | M + M |
| 3 | Story 3 — Supabase Data and Access Foundation | L | M + M + L |
| 4 | Story 4 — Customer Menu | M | M + M + L + M |
| 5 | Story 5 — Cart and Pickup Order Submission | L | M + M + L + M + L |
| 6 | Story 6 — Staff Order Management | L | M + M + L + M + L + L |
| 7 | Story 6.1 — Customer UI Design Refinement | L | M + M + L + M + L + L + L |
| 8 | Story 6.2 — Full Menu from Workbook | L | M + M + L + M + L + L + L + L |
| 9 | Story 6.3 — Preview Comparison and Frontend Alignment | L | M + M + L + M + L + L + L + L + L |
| 10 | Story 6.4 — Mobile Menu and Navigation Refinement | M | M + M + L + M + L + L + L + L + L + M |
| 11 | Story 6.5 — Hero Order Now Navigation | S | M + M + L + M + L + L + L + L + L + M + S |
| 12 | Story 7 — Admin Menu Management | L | M + M + L + M + L + L + L + L + L + M + S + L |
| 12 (tied path) | Story 6.6 — Rules-Based AI Decides FAQ and Menu Helper | M | M + M + L + M + L + L + L + L + L + M + S + M |

## Parallel Waves

The prerequisites and explicit review gate result in the following ordered waves. Each wave begins only after its prerequisites in earlier waves are complete; do not begin the next wave until the prior wave completes.

### Wave 1 — Test Foundation
- Story 1 — Test Infrastructure (M)

### Wave 2 — Application Shell
- Story 2 — Application Shell (M)

### Wave 3 — Data and Access Foundation
- Story 3 — Supabase Data and Access Foundation (L)

### Wave 4 — Customer Menu
- Story 4 — Customer Menu (M)

### Wave 5 — Order Submission
- Story 5 — Cart and Pickup Order Submission (L)

### Wave 6 — Staff and Walking Skeleton
- Story 6 — Staff Order Management (L)

**Checkpoint gate:** complete Checkpoint 1 After Story 6 and receive developer review before starting Story 6.1.

### Wave 7 — Customer UI Design Refinement
- Story 6.1 — Customer UI Design Refinement (L)

### Wave 8 — Full Menu Import
- Story 6.2 — Full Menu from Workbook (L)

### Wave 9 — Preview Comparison and Frontend Alignment
- Story 6.3 — Preview Comparison and Frontend Alignment (L)

### Wave 10 — Mobile Menu and Navigation Refinement
- Story 6.4 — Mobile Menu and Navigation Refinement (M)

**Checkpoint gate:** complete Checkpoint 2 After Story 6.4 and receive developer review before starting Story 6.5.

### Wave 11 — Hero Order Now Navigation
- Story 6.5 — Hero Order Now Navigation (S)

### Wave 12 — Admin Menu and Rules-Based FAQ/Menu Helper
- Story 7 — Admin Menu Management (L)
- Story 6.6 — Rules-Based AI Decides FAQ and Menu Helper (M)

Both stories depend on Story 6.5 and may be eligible in the same wave. Their exact file ownership/shared-write safety is unspecified; coordinate before parallel implementation.

## Notes on Shape

- **Shared-write areas:** Story 3 establishes data/access foundations used by Stories 4–7; Stories 6.1–6.6 refine customer presentation, menu data, ordering navigation, and the customer helper. Exact files and module ownership are unspecified, so shared-write safety cannot be established.
- **Potentially distinct additions:** Story 7's admin area and Story 6.6's customer helper both depend on Story 6.5; their same-wave placement does not establish that parallel edits are safe.
- **Dependent/refining work:** Story 5 depends on Stories 3 and 4; Story 6 depends on Story 5; Story 6.1 depends on Story 6 and Checkpoint 1; Story 6.2 depends on Story 6.1; Story 6.3 depends on Story 6.2; Story 6.4 depends on Story 6.3; Story 6.5 depends on Story 6.4 and follows Checkpoint 2; Stories 6.6 and 7 depend on Story 6.5, with Story 7 also depending on Stories 3, 4, and 6.1.

## Cross-Check and Findings

- Every one of the thirteen stories appears exactly once in the waves; checkpoints are excluded from the graph and waves.
- All declared prerequisites are in earlier waves, and Checkpoint 1 before Story 6.1 and Checkpoint 2 before Story 6.5 are respected.
- The two tied structurally longest paths each contain twelve of the thirteen stories and differ only at the terminal branch (Story 7 or Story 6.6).
- No `Depends on`/`Enables` mismatch or other malformed graph edge was found.
- S/M/L labels do not define numeric duration weights; the critical path is reported structurally, without estimating time.
