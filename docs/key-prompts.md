# Significant AI prompts

These are labelled extracts from the historical instructions, not complete
transcripts. The linked source files retain the full prompts.

## 1. Initial application framework and architecture

**Source:** [Initial project scaffolding](ballykeel_initial_prompt.md), sections 1–3.

> The business requires a simple web-based trade portal through which staff can upload product information and manage customer price levels, while authenticated trade customers can search for parts, view their individual discounted prices and check stock availability.
>
> Establish the initial application framework and development environment.
>
> Do not implement the complete application at this stage. Subsequent functionality will be implemented incrementally using separate prompts.

**Purpose and decisions:** Establish the assessment context, a phased
implementation and the Next.js, PostgreSQL and Drizzle stack rather than
building every feature at once. The prompt prioritized understandable,
reviewable code and proportionate complexity.

**Outcome and significance:** The initial framework provided the application
layout, database schema, seed, migration and test infrastructure. Subsequent
phases built on that shared foundation; see the
[development log](development-log.md#initial-application-scaffolding).

## 2. CSV import and transactional updates

**Source:** [Phase 3 instructions](phase_3_instructions.md), sections 2 and 4.

> Implement the staff-only CSV product import functionality.
>
> The database must not be modified during the preview stage.
>
> Use Papa Parse for CSV parsing and Zod for input validation.
>
> Reuse existing dependencies wherever possible.

**Purpose and decisions:** Define a staff-only validate, preview, confirm or
cancel workflow, with no writes during preview and reuse of the existing
stack. The complete prompt also specifies transactional confirmation and
handling of invalid and duplicate records.

**Outcome and significance:** The implementation validates CSV input,
revalidates on confirmation and applies accepted changes in a transaction.
Its preview and signed token protect against stale catalogue state. Real
PostgreSQL rollback and concurrency were subsequently tested in Phase 6B,
not established by the original mocked service tests; see the
[development log](development-log.md#phase-3-csv-product-import) and
[Phase 6 review](phase-6-review.md#stage-b-remediation-and-verification).

## 3. Phase 6 Stage A review and verification

**Source:** [Phase 6 instructions](phase_6_instructions.md), sections 1 and 3.

> Do not assume that the number of tests establishes adequate coverage.
>
> Produce a prioritised findings report before modifying application code.
>
> Do not proceed automatically from Stage A to Stage B. Wait for my approval.

**Purpose and decisions:** Separate investigation from approved remediation,
verify actual implementation and evidence, and challenge test-count-based
assumptions before making changes.

**Outcome and significance:** The AI-assisted review found, among other
issues, that equivalent localhost destinations could bypass the integration
database guard and that mocked transactions did not establish PostgreSQL
rollback. The developer approved Stage B, which strengthened the guard and
added isolated PostgreSQL tests. The historical findings and later evidence
are recorded in the [Phase 6 review](phase-6-review.md); the guard issue is
also documented as [M013](mistakes.md#m013--integration-safety-guard-compared-url-strings-not-equivalent-destinations).
