# Ballykeel Trade Portal — Phase 6 Stage B: Approved Corrective Implementation

## 1. Approval and context

I have reviewed `docs/phase-6-review.md` and `docs/development-log.md`.

Stage A is approved.

Proceed with Stage B subject to the decisions, priorities and safeguards below.

Use the existing Stage A findings F1–F10 and the original Phase 6 instructions as the basis for implementation.

The established baseline is:

- Node.js 22.24.0.
- pnpm 10.28.2.
- 175 passing unit tests across 12 files.
- No failed or skipped unit tests.
- Lint, typecheck and production build passed.
- Full and production dependency audits reported no known vulnerabilities.
- No PostgreSQL integration test files exist.
- The integration database guard has a confirmed destination-comparison defect.
- Customer price-level audit history is not implemented.

Preserve all existing working business functionality.

Do not generate additional tests merely to increase the test count.

## 2. Approved implementation priorities

Implement the corrections in the following order:

1. F1 — Integration database safety.
2. F2 — Real PostgreSQL integration tests.
3. F3 — Cross-feature integration and access-control verification.
4. F6 — Code coverage reporting.
5. F7 — Reproducible installation and documentation.
6. F8 — Development seed protection.
7. F5 — Version-based optimistic concurrency.
8. F10 — Transactional customer price-level audit trail.
9. F4 — Proportionate authentication hardening.
10. F9 — Safe database-unavailability handling.
11. F10 — GitHub Actions continuous integration.

The first three items are the highest priority.

Audit history, version-based concurrency, authentication hardening, outage handling and CI are additional approved enhancements. If time becomes constrained, report unfinished optional work rather than compromising mandatory functionality or verification.

## 3. F1 — Integration database safety

Correct the integration database guard before introducing or executing any database-mutating integration tests.

Review `tests/integration/setup.ts` and all database connection initialisation paths.

Extract the safety validation into a small, independently testable function or module.

The guard must fail closed.

Validate:

- Explicitly configured TEST_DATABASE_URL.
- Valid PostgreSQL connection URL.
- Permitted local database destination.
- Required test database name.
- Explicit development database configuration for comparison during local execution.
- Non-production execution environment.
- Unambiguous connection options.

Normalise equivalent localhost aliases and implicit/default PostgreSQL ports when comparing database destinations.

Do not assume different usernames, passwords or URL strings identify different databases.

Review URL encoding, IPv6 loopback addresses, query parameters and other connection options that might alter the effective destination.

Reject unsupported or ambiguous connection options.

Ensure the database driver receives the same validated connection configuration.

Never fall back to DATABASE_URL if TEST_DATABASE_URL is missing.

Ensure all migration, fixture creation, cleanup and integration service connections use the validated test destination.

Validate the actual connected database identity before performing destructive fixture operations.

Do not print connection credentials.

Add database-free tests demonstrating that equivalent database destinations cannot bypass the guard.

Test missing configuration, malformed URLs, localhost aliases, explicit and implicit ports, remote hosts, incorrect database names, production mode and ambiguous connection options.

### Separate PostgreSQL test container

Create a dedicated `compose.test.yaml` configuration for PostgreSQL 16 integration testing.

Suggested configuration:

- Separate Docker Compose project or otherwise isolated test service.
- Database name: `ballykeel_test`.
- Host port: 5433.
- Separate test-only database username and password.
- Localhost-only port binding.
- Health check.
- Disposable storage.
- No shared development database volume.

Do not modify or replace the existing development PostgreSQL container.

Do not mount the existing development database volume into the test container.

Use separate test credentials that cannot authenticate to the development database.

Document how to start, inspect and stop the test container.

Add explicit test environment configuration examples without committing actual secrets.

For CI, support an explicitly configured isolated PostgreSQL service without weakening the local safety requirements.

Do not execute destructive integration tests until the guard tests pass and the intended test database destination has been verified.

## 4. F2 — Real PostgreSQL integration tests

Use the existing Vitest integration configuration and actual PostgreSQL 16.

Apply the committed Drizzle migrations to the isolated test database.

Do not generate unnecessary migrations for existing schema definitions.

Create deterministic test fixtures using test-specific setup code.

Do not run the normal development seed against the existing development database.

Ensure integration tests are repeatable.

Serialize suites that share mutable database fixtures.

Close all database connections after execution.

Add focused integration tests covering the following.

### Database schema and constraints

- Committed migrations apply successfully to an empty database.
- Duplicate email addresses are rejected.
- Duplicate product part numbers are rejected.
- Invalid price levels and user roles are rejected.
- Negative product prices and stock quantities are rejected.
- Required fields are enforced.
- Customer foreign keys and role/account consistency constraints are enforced.

### CSV import

- Valid new products are inserted.
- Existing products are updated without duplication.
- Existing primary keys and creation timestamps are preserved.
- Unchanged records are not unnecessarily updated.
- Omitted products remain unchanged.
- Mixed valid and invalid records follow the documented acceptance policy.
- Duplicate records follow the documented rejection policy.
- Preview operations do not mutate the database.
- Stale or invalid confirmations do not mutate the database.
- Repeated confirmations cannot cause unintended changes.
- A genuine multi-write database failure causes the complete transaction to roll back.
- Competing imports cannot silently overwrite data using an outdated preview.

Exercise the actual production import service and database transaction implementation.

Use controlled test-only failure injection where necessary.

Do not mock PostgreSQL transaction behaviour and describe it as a real rollback test.

### Product search

- Exact and partial part-number matching.
- Description matching.
- Case-insensitive matching.
- Exact-match prioritisation.
- Deterministic ordering.
- Pagination.
- Literal wildcard handling.
- Apostrophes and SQL injection-like input.
- Correct customer-specific pricing.
- Correct stock availability.
- Safe customer-facing response fields.

### Customer management

- Successful price-level changes.
- Unchanged price levels do not mutate the database.
- Invalid customer IDs and price levels are rejected.
- Unrelated customer records remain unchanged.
- Product catalogue records remain unchanged.
- Competing updates based on the same original state cannot both succeed.

Use independent database assertions to verify committed state.

## 5. F3 — Cross-feature integration tests

Implement the previously specified workflows A–F where coverage is missing.

Prioritise:

### Import and search

Staff imports a product and an authenticated customer subsequently receives the correct discounted price and stock availability.

### Catalogue update

Staff updates an existing product's price and stock. Subsequent customer searches reflect the committed changes.

### Customer price-level change

A customer initially receives Bronze pricing. Staff changes that customer to Gold. Subsequent searches use Gold pricing without requiring a new customer identity or authentication session.

Verify that other customer accounts and product list prices remain unchanged.

### Rejected import

An invalid product update is rejected and the previously valid product remains searchable at its original price.

### Unauthorised mutation

A customer or unauthenticated caller attempts a staff-only operation. The operation is rejected and database state remains unchanged.

### Transaction failure

A controlled failure during a multi-write operation results in no partially committed business changes.

Exercise actual application services and PostgreSQL.

Clearly identify any mocked authentication boundary.

Do not describe service-level integration tests as full browser end-to-end tests.

## 6. F6 — Code coverage reporting

Add the appropriate `@vitest/coverage-v8` version compatible with the installed Vitest 4.1.12 version.

Add:

```bash
pnpm test:coverage
```

Configure terminal and HTML coverage reports.

Report statement, branch, function and line coverage.

Ensure important business logic and security-sensitive modules are included.

Preserve the existing coverage directory Git exclusion.

Inspect uncovered branches and add meaningful tests where important behaviour remains untested.

Do not impose arbitrary coverage targets.

Do not exclude important source files to inflate coverage percentages.

Distinguish unit-test coverage from integration-test evidence.

## 7. F7 — Installation and reproducibility

Correct README installation instructions.

A fresh installation should apply committed migrations using the existing migration command.

It should not require generating a new migration.

Document:

- Required Node.js and pnpm versions.
- Frozen-lockfile dependency installation.
- Environment configuration.
- Authentication secret generation.
- Development PostgreSQL startup.
- Committed migration application.
- Demonstration data initialisation.
- Application startup.
- Demonstration credentials.
- Unit testing.
- Coverage reporting.
- Separate test container startup.
- Integration test environment configuration.
- Integration test execution and teardown.

Update the introductory application description to reflect completed functionality rather than scaffolding.

Where practical, verify the documented procedure using a clean checkout and isolated database.

Do not modify the existing development environment to simulate a fresh installation.

## 8. F8 — Seed protection

Strengthen the development seed safety controls.

Require an explicit development-only opt-in, such as:

```dotenv
ALLOW_DEMO_SEED=true
```

Reject production execution, missing opt-in and unsafe or ambiguous database destinations.

Do not treat NODE_ENV alone as sufficient protection.

Prefer non-destructive default seed behaviour:

- Insert missing demonstration customers.
- Insert missing demonstration users.
- Insert missing demonstration products.
- Preserve existing passwords.
- Preserve existing user roles.
- Preserve existing customer price levels.
- Preserve existing product prices and stock.

Do not silently overwrite existing records.

Detect and report conflicting existing demonstration identities rather than modifying unrelated accounts.

If an explicit demonstration reset operation is considered necessary, require separate confirmation and appropriate database safeguards.

Do not implement an unnecessary general-purpose database reset utility.

Update documentation to describe the actual seed behaviour and limitations.

Add tests for unsafe destinations, missing opt-in, production execution and repeatability.

Do not execute the revised seed against the existing development database without my explicit permission.

## 9. F5 — Version-based optimistic concurrency

Replace the existing expected-price-level-only concurrency mechanism with reliable version-based optimistic concurrency.

Add a non-null integer `version` column to the customer table with an initial value of 1.

Use a non-destructive Drizzle migration.

Preserve existing customer records.

Include the current record version in the staff customer editing interface and validated update request.

Treat the submitted version as a concurrency precondition, not an authorisation credential.

The database mutation must atomically:

- Match the target customer ID.
- Match the expected record version.
- Apply the new price level.
- Increment the version.
- Update the modification timestamp.

Use parameterised Drizzle queries.

Do not use a separate read followed by an unconditional update.

A stale version must result in a rejected update and an actionable message asking the staff user to refresh the customer information.

No-op changes must not increment the version or modification timestamp.

Preserve all existing server-side authorisation and strict input validation.

Add tests for:

- Successful update increments version.
- No-op update preserves version.
- Incorrect expected version is rejected.
- Competing updates from the same original version.
- Bronze-to-Gold-to-Bronze ABA sequence.
- Unrelated customer records remain unchanged.

Verify actual concurrency behaviour against the isolated PostgreSQL database.

## 10. F10 — Customer price-level audit trail

Implement the previously specified Phase 5.1 audit trail.

Create a small table named `customer_price_level_history`, or an equivalent name consistent with existing conventions.

Include:

- Unique audit record ID.
- Customer ID.
- Previous price level.
- New price level.
- Changed-by staff user ID.
- Change timestamp.

Optionally record the resulting customer record version if useful.

Use existing identifier types and price-level definitions.

Apply appropriate constraints, foreign keys and indexes.

Use timezone-aware timestamps.

Preserve historical records.

Do not fabricate historical events for changes that occurred before the audit feature was introduced.

### Transactional behaviour

Every genuine successful price-level change must create exactly one audit record.

The customer update, version increment and audit insertion must occur within the same PostgreSQL transaction.

Obtain the previous price level from authoritative database state.

Obtain the staff identity from the authenticated and verified server-side context.

Do not trust browser-supplied audit information.

If the audit insertion fails, roll back the customer update and version increment.

Do not create successful-change audit records for cancelled, invalid, unauthorised, stale, unchanged or failed operations.

### Staff audit history

If straightforward, provide a compact read-only Price-Level History section in the staff customer management interface.

Show:

- Customer business name.
- Previous price level.
- New price level.
- Responsible staff user.
- Change timestamp.

Limit the number of records retrieved.

Protect audit retrieval with independent server-side staff authorisation.

Do not expose audit records to customers.

Do not implement editing or deletion of audit records through the application.

### Verification

Add tests verifying successful audit insertion, correct actor identity, correct previous/new values, no-op handling, stale updates, unauthorised requests and transactional rollback.

Use real PostgreSQL integration tests to establish atomicity.

Do not describe application-level audit records as tamper-proof against privileged database administrators.

## 11. F4 — Authentication hardening

Preserve the existing Auth.js authentication architecture.

Address the obvious difference in credential-verification behaviour between known and unknown accounts.

Consider performing a bcrypt comparison against a fixed, valid dummy hash when the account does not exist.

Use an appropriate work factor consistent with normal password verification.

Do not generate a new dummy hash for every login request.

Ensure the dummy comparison cannot authenticate an unknown account.

Preserve generic authentication failure messages.

Add tests verifying that known-account and unknown-account failure paths perform the intended password-verification work.

Do not claim that this eliminates all timing side channels.

Document login rate limiting, account lockout, MFA, password recovery and cross-device session revocation as production-readiness limitations.

Do not introduce a distributed rate-limiting system or additional infrastructure solely for this assessment.

## 12. F9 — Database unavailability

Review the reported database-unavailability behaviour in RootLayout and getCurrentUser.

Implement a simple, safe unavailable/error experience where practical.

Distinguish:

- Unauthenticated user.
- Authenticated user whose identity has been successfully verified.
- User whose identity cannot currently be verified because the database is unavailable.

Do not silently convert database errors into authenticated success.

Protected operations must continue to fail closed.

Avoid exposing database connection details, SQL statements, stack traces or credentials.

Provide an appropriate user-facing service-unavailable message.

Where practical, allow public informational content to remain accessible without weakening protected functionality.

Add focused tests for the relevant failure paths.

Do not stop the existing development database to test this behaviour without my permission.

Use controlled test failures or the disposable test database.

## 13. F10 — GitHub Actions continuous integration

Create a small GitHub Actions workflow if the essential corrections and integration tests are complete.

Use:

- Node.js 22.
- The pinned pnpm version.
- Frozen-lockfile dependency installation.
- ESLint.
- TypeScript checking.
- Unit tests.
- Coverage reporting.
- PostgreSQL 16 integration tests.
- Production build.

Use an isolated PostgreSQL service database with test-only credentials.

Preserve the integration database safety guard.

Do not use actual development or production secrets.

Use minimal workflow permissions.

Do not add deployment automation.

Do not automatically commit or push the workflow.

Review whether the tracked `MotorFactors.iml` file provides any project-specific benefit. If unnecessary, propose removing it from version control and updating `.gitignore`.

## 14. Database migration safeguards

The approved version column and audit table require schema changes.

Generate the necessary non-destructive migration or migrations.

Review the generated SQL before applying it.

Apply and verify migrations against the isolated test database first.

Do not automatically apply schema changes to the existing development database.

Provide the exact development migration command for me to execute after reviewing the SQL.

Do not reset, reseed or delete the development database.

Do not delete its Docker volume.

## 15. Additional review requirements

Investigate and add missing tests for:

- Header-only CSV files.
- Request streaming and upload size boundaries.
- The existing `parts-additional-and-changed.csv` sample.
- Real repeated import confirmation.
- Transaction failures.
- Concurrent imports.
- Important uncovered authorisation branches.
- Actual PostgreSQL constraints.

Review the discrepancy between earlier development log statements about sample CSV coverage and the Stage A test inventory.

Correct documentation where necessary.

Retain existing dependency overrides unless evidence supports changing them.

Avoid unrelated framework or major dependency upgrades.

## 16. Verification after each implementation group

Work incrementally.

After each significant group of changes, run the relevant checks.

Do not proceed past a failed safety prerequisite.

Preserve existing tests unless a legitimate behavioural change requires updating their expectations.

Do not weaken assertions merely to obtain passing results.

Record:

- Files changed.
- Reason for the changes.
- Actual test results.
- Problems encountered.
- Corrective actions.
- Remaining limitations.

If an important implementation decision differs from this approved plan, explain the reason before proceeding.

## 17. Final Stage B verification

Where the environment permits, execute:

```bash
pnpm lint
pnpm typecheck
pnpm test
pnpm test:coverage
pnpm test:integration
pnpm build
pnpm audit
pnpm audit --prod
```

Run the integration suite at least twice to establish repeatability.

Verify that the existing development database has not been modified by integration tests.

Do not report skipped tests as passed.

Do not claim that CI has passed unless the workflow has actually executed.

Do not claim browser-level verification unless it has actually been performed.

## 18. Documentation

Update:

- `README.md`
- `docs/development-log.md`
- `docs/phase-6-review.md`

Preserve the original Stage A findings and baseline.

Add a Stage B remediation section mapping each finding to:

- Implemented correction.
- Relevant source files.
- Automated tests.
- Actual verification results.
- Remaining limitations.
- Current status.

Provide a concise manual browser verification checklist.

Document actual AI-generated mistakes and corrective actions where they occur.

Do not invent mistakes, developer review activities or test results.

## 19. Completion summary

Report:

1. Original baseline.
2. Findings addressed.
3. Findings partially addressed.
4. Findings deferred.
5. Files created or modified.
6. Dependencies added.
7. Test database configuration.
8. Database guard verification.
9. Database migrations.
10. Unit test results.
11. Integration test results.
12. Code coverage results.
13. Transaction and concurrency verification.
14. Audit trail implementation.
15. Authentication and seed hardening.
16. CI configuration.
17. Dependency audit results.
18. Remaining manual verification.
19. Outstanding risks and limitations.
20. Commands I must execute manually.

Do not create Git commits or push changes automatically.

Do not modify the existing development database without explicit permission.

Stop after Stage B and its verification summary.

Wait for my review before proceeding to Stage C or Phase 7.