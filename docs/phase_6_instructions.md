# Ballykeel Trade Portal — Phase 6: Code Review, Integration Testing and Security Verification

## 1. Project context

You are acting as an AI software development assistant and code reviewer, helping me complete a practical software engineering assessment for a Junior Developer position at Irish B2B software and systems company.

The application is a trade customer portal for the fictional Ballykeel Motor Factors.

Repository:

https://github.com/MichaelMcKibbin/MotorFactors

The following development phases have been completed:

- Phase 1: Project framework, database schema and seed data.
- Phase 2: Authentication, authorisation and customer account isolation.
- Phase 3: CSV import, validation, preview, confirmation and transactional updates.
- Phase 4: Customer product search, server-side pricing and stock availability.
- Phase 5: Staff customer price-level management.
- Phase 5.1: Customer price-level audit trail, subject to verification of the actual implementation.

The project currently has approximately 175 automated tests.

Do not assume that the number of tests establishes adequate coverage.

The objective of this phase is to identify important omissions, verify existing functionality, improve meaningful test coverage and resolve significant security, reliability and data integrity issues.

The assessment has a maximum development time of four hours. Keep this phase proportionate to a small practical assessment application.

I am the responsible developer and must be able to understand, review and explain all generated code.

## 2. Existing technology

Preserve the existing technology stack:

- Node.js 22.
- pnpm.
- Next.js App Router.
- React.
- TypeScript strict mode.
- Tailwind CSS.
- PostgreSQL 16.
- Drizzle ORM and Drizzle Kit.
- Auth.js.
- bcryptjs.
- Zod.
- Papa Parse.
- Vitest.
- Docker Compose.

Inspect the actual installed versions and configuration.

Preserve the project-specific Node.js runtime configuration in `pnpm-workspace.yaml`.

Do not introduce a new application framework, database abstraction layer, authentication library or testing framework without a compelling reason.

## 3. Development approach

Divide Phase 6 into three stages.

### Stage A — Investigation and review

Inspect the complete repository and identify:

- Existing functionality.
- Existing automated tests.
- Existing test coverage.
- Missing or incomplete functionality.
- Security weaknesses.
- Data integrity weaknesses.
- Inadequate error handling.
- Unnecessary complexity.
- Documentation inconsistencies.
- Deployment and installation problems.

Produce a prioritised findings report before modifying application code.

### Stage B — Corrective implementation

After I review and approve the findings, address significant issues in priority order.

Add missing tests and make focused corrections.

Preserve working functionality.

### Stage C — Final verification

Execute the complete verification suite.

Document actual results, unresolved limitations and any remaining manual verification requirements.

Do not proceed automatically from Stage A to Stage B. Wait for my approval.

## 4. Initial repository inspection

Inspect:

- `package.json`.
- `pnpm-lock.yaml`.
- `pnpm-workspace.yaml`.
- `.gitignore`.
- `.env.example`.
- Docker Compose configuration.
- Next.js configuration.
- TypeScript configuration.
- ESLint configuration.
- Vitest configuration.
- Integration test configuration.
- Drizzle configuration.
- Database schema.
- Database migrations.
- Seed implementation.
- All application routes.
- All server actions and API route handlers.
- Authentication and authorisation helpers.
- Database access services.
- CSV parsing and validation modules.
- Pricing modules.
- Customer management modules.
- Audit trail implementation, if present.
- Existing unit and integration tests.
- Sample CSV files.
- README.
- Development log.

Use actual filenames, functions, types, routes and database table names in your findings.

Do not rely solely on README descriptions.

Identify whether the current working tree differs from the committed repository.

Do not overwrite uncommitted changes.

## 5. Establish the baseline

Where the environment permits, execute:

```powershell
git status
pnpm node --version
pnpm --version
pnpm lint
pnpm typecheck
pnpm test
pnpm build
```

Record:

- Actual Node.js version.
- Actual pnpm version.
- Number of test files.
- Number of passing tests.
- Number of failing tests.
- Number of skipped tests.
- Lint results.
- Type-check results.
- Build results.
- Warnings and deprecation messages.

Do not suppress failures.

Do not modify tests merely to make them pass.

Investigate the cause of failures.

Do not claim that commands have been executed if the environment prevents their execution.

## 6. Requirements traceability

Create a requirements traceability matrix mapping the original assessment requirements to:

- Implementing source files.
- Relevant functions or services.
- Existing automated tests.
- Manual verification evidence.
- Missing verification.
- Current status.

Cover:

1. Staff authentication.
2. Trade customer authentication.
3. Customer account isolation.
4. Staff CSV upload.
5. CSV validation and sensible bad-row handling.
6. Product creation and updates.
7. Customer product search.
8. Customer-specific trade pricing.
9. Bronze 10% discount.
10. Silver 15% discount.
11. Gold 20% discount.
12. Stock availability.
13. Staff customer price-level changes.
14. Automated tests.
15. Application setup instructions.
16. Demonstration accounts.

Also identify additional implemented enhancements, including:

- CSV preview and confirmation.
- Duplicate detection.
- Transactional imports.
- Search pagination.
- Optimistic concurrency protection.
- Customer price-level audit history, if implemented.

Distinguish mandatory assessment requirements from optional enhancements.

Do not treat an unimplemented optional enhancement as a failure to meet the assessment requirements.

## 7. Existing test inventory

Review all existing automated tests before adding new ones.

Group tests by functionality:

- Authentication.
- Authorisation.
- Session handling.
- Customer account isolation.
- CSV parsing.
- CSV validation.
- Duplicate handling.
- Currency conversion.
- Import preview.
- Confirmation token integrity.
- Database import behaviour.
- Product search.
- Search input validation.
- Pricing calculations.
- Stock availability.
- Customer management.
- Concurrent updates.
- Audit logging.
- Database constraints.
- Integration testing.

Identify:

- Well-covered behaviour.
- Missing boundary cases.
- Missing failure scenarios.
- Tests that duplicate existing coverage.
- Tests that assert implementation details unnecessarily.
- Tests that mock the functionality they are intended to verify.
- Tests that cannot establish real PostgreSQL behaviour.
- Tests that may pass even when the underlying business rule is incorrect.

Do not add tests solely to increase the test count.

## 8. Code coverage

Determine whether code coverage reporting is already configured.

If not, propose adding the appropriate Vitest-compatible coverage provider, preferably `@vitest/coverage-v8` at a version compatible with the installed Vitest version.

Add a command such as:

```powershell
pnpm test:coverage
```

Generate useful coverage reports for:

- Statements.
- Branches.
- Functions.
- Lines.

Include terminal and HTML reports where practical.

Ensure the generated coverage directory is excluded from Git.

Prioritise coverage of:

- Authentication and authorisation helpers.
- Business rules.
- Validation modules.
- CSV parsing and import logic.
- Pricing calculations.
- Customer management services.
- Audit logging.
- Security-sensitive error paths.

Do not impose arbitrary 100% coverage requirements.

Do not exclude important source files merely to improve reported coverage.

Do not confuse high code coverage with proof of correctness.

Identify significant uncovered branches and determine whether they represent realistic failure scenarios.

## 9. PostgreSQL integration test environment

Inspect the existing integration test configuration and database safety guard.

The published README describes a dedicated `TEST_DATABASE_URL` and a database name ending in `_test`.

Verify that the implementation actually enforces these safeguards.

Use a separate PostgreSQL database for integration testing, for example:

```text
ballykeel_test
```

Use the existing Docker-hosted PostgreSQL server where appropriate.

The integration test database must:

- Be explicitly configured.
- Be separate from the application database.
- Use the existing database schema and migrations.
- Contain deterministic test fixtures.
- Be isolated from development data.
- Support repeatable test execution.

Never execute destructive integration tests against the development database.

Never delete the development Docker volume.

Never reset the development database.

Never expose database credentials in source code or test output.

Verify that the test environment rejects:

- Missing test database configuration.
- The configured development database.
- Production mode.
- Database names that do not satisfy the existing test safety convention.
- Non-local database destinations if prohibited by the existing safety guard.

Ensure database connections are closed after tests.

Prevent parallel integration tests from interfering with one another.

Do not silently skip integration tests and report them as passing.

Document the exact setup and execution procedure.

## 10. Database schema and constraints

Review the actual PostgreSQL schema and migrations.

Verify appropriate enforcement of:

- Unique user email addresses.
- Unique product part numbers.
- Valid user roles.
- Valid customer price levels.
- Non-negative product list prices.
- Non-negative stock quantities.
- Required fields.
- Customer and user foreign-key relationships.
- Audit record foreign-key relationships, if implemented.

Add real PostgreSQL integration tests for important constraints where coverage is missing.

Verify that invalid records cannot be persisted simply by bypassing application-level validation.

Review the generated migrations for destructive or unintended changes.

Verify that the committed migrations can create the complete schema in an empty test database.

Do not introduce unnecessary schema changes.

## 11. Authentication review

Inspect the existing Auth.js configuration and credential validation.

Verify:

- Passwords are hashed using the existing bcrypt implementation.
- Plaintext passwords are never stored in the database.
- Password hashes are never returned to the browser.
- Valid credentials authenticate successfully.
- Invalid credentials are rejected.
- Unknown email addresses are rejected.
- Incorrect passwords are rejected.
- Email normalisation behaves consistently.
- Authentication failures do not unnecessarily reveal whether an account exists.
- Session cookies use appropriate security settings.
- Authentication secrets remain server-side.
- Logout invalidates the current browser session as intended.
- Protected routes cannot be accessed after logout.

Review session expiry and invalidation behaviour.

Verify that deleted users, changed roles and invalid customer associations are handled safely.

Review login rate limiting and brute-force protection.

If these controls are not implemented, identify them as production-readiness limitations.

Do not introduce a complex rate-limiting infrastructure solely for the assessment.

## 12. Authorisation and access-control review

Identify every sensitive application entry point.

Review:

- Protected layouts.
- Server-rendered pages.
- Server actions.
- API route handlers.
- Data retrieval services.
- Database mutation services.

Verify that authorisation is enforced on the server.

Do not rely on hidden buttons or navigation links.

Test the following access-control matrix:

| Operation | Unauthenticated | CUSTOMER | STAFF |
|---|---|---|---|
| Staff dashboard | Denied | Denied | Allowed |
| Staff CSV preview | Denied | Denied | Allowed |
| Staff CSV confirmation | Denied | Denied | Allowed |
| Staff customer listing | Denied | Denied | Allowed |
| Staff price-level update | Denied | Denied | Allowed |
| Staff audit history, if present | Denied | Denied | Allowed |
| Trade dashboard | Denied | Allowed | Denied |
| Customer product search | Denied | Allowed | Denied |
| Customer account details | Denied | Own account only | Denied |

Use the existing application design where role-specific behaviour differs, and explain any intentional differences.

Test direct requests to sensitive operations rather than testing only page navigation.

Verify that browser-supplied role values, user IDs and customer IDs cannot bypass access controls.

Review both horizontal and vertical privilege escalation risks.

## 13. Customer data isolation

Inspect all customer-facing response types and database queries.

Verify that the authenticated customer can access only their own account information.

Verify that customer-facing product search responses contain only the intended information:

- Part number.
- Product description.
- Customer-specific trade price.
- Stock availability.

Check that responses do not expose:

- Other customer accounts.
- Other customers' assigned price levels.
- Other customers' private information.
- Password hashes.
- Authentication secrets.
- Internal audit information.
- Unnecessary database identifiers.
- Raw product list prices, where intentionally withheld.
- Exact stock quantities, where intentionally withheld.

Inspect actual serialized responses and server-to-client component boundaries.

Do not assume that information is protected simply because it is not visibly rendered.

Review Next.js caching behaviour and verify that customer-specific responses cannot be incorrectly shared between authenticated users.

Document the limitation that customers may infer possible tier prices from known fixed discount percentages or voluntarily share their own prices.

Do not claim that application access controls can prevent all price inference or voluntary disclosure.

## 14. CSV import security and validation

Review the complete CSV import workflow.

Verify that file-level validation correctly handles:

- Empty files.
- Header-only files.
- Missing required headers.
- Duplicate headers.
- Unexpected additional columns.
- Invalid file extensions.
- Invalid UTF-8.
- Binary content.
- Oversized files.
- Excessive record counts.
- Malformed CSV quoting.
- UTF-8 byte order marks.
- CRLF and LF line endings.
- Quoted commas.
- Escaped quotation marks.
- Multiline quoted fields.

Verify that record-level validation correctly handles:

- Missing part numbers.
- Missing descriptions.
- Missing prices.
- Missing stock values.
- Negative prices.
- Negative stock.
- Fractional stock.
- Invalid numeric formats.
- Excessive decimal precision.
- Numeric overflow.
- Zero prices.
- Zero stock.
- Leading zeros in part numbers.
- Whitespace normalisation.
- Case normalisation.
- Duplicate normalised part numbers.

Reuse existing tests wherever possible.

Verify that application-level file size and record count limits are compatible with Next.js request body limits.

Inspect whether oversized requests are rejected sufficiently early.

Do not introduce unnecessary file-processing infrastructure.

## 15. CSV preview and confirmation integrity

Verify that preview operations do not modify the database.

Review the signed confirmation token implementation.

Test:

- Valid token.
- Tampered token.
- Malformed token.
- Expired token.
- Token used by a different staff user.
- Token used by an unauthorised customer.
- Original file modified after preview.
- Catalogue modified after preview.
- Confirmation without a valid preview.
- Repeated confirmation.
- Cancellation.

Verify that confirmation repeats server-side validation.

Verify that the original file and authoritative database state are used rather than trusting browser-supplied preview results.

Review the signing secret and token expiry handling.

Verify that secret values are not exposed in logs or responses.

Verify that failed or rejected confirmations leave the database unchanged.

Do not claim that the preview can detect every commercially incorrect spreadsheet.

## 16. Real PostgreSQL CSV import tests

Prioritise database-backed integration tests for the following scenarios.

### New products

Import valid new products.

Verify that:

- The expected records are inserted.
- Part numbers are normalised correctly.
- Prices are stored as exact integer cents.
- Stock quantities are correct.

### Existing products

Import updates to existing products.

Verify that:

- Existing records are updated rather than duplicated.
- Existing primary keys are preserved.
- Creation timestamps are preserved.
- Modification timestamps change appropriately.

### Mixed valid and invalid records

Import a file containing both valid and invalid records.

Verify that:

- Valid accepted records are committed.
- Invalid records are excluded.
- Rejected records are reported correctly.
- Duplicate records follow the documented rejection policy.

### Unchanged products

Verify that unchanged records do not cause unnecessary database updates.

### Omitted products

Verify that existing products absent from an uploaded CSV are not deleted.

### Transaction rollback

Create a controlled failure during a multi-record import using the isolated test database.

Verify that no partial accepted-record changes remain committed.

Use a realistic database failure or suitable controlled fault-injection technique.

Do not mock the database transaction itself when claiming to verify PostgreSQL rollback.

### Concurrent imports

Verify that competing imports cannot silently overwrite data using an outdated preview.

Exercise the actual database locking and stale-state checks where practical.

Document any concurrency behaviour that remains unverified.

## 17. Product search review

Inspect the actual PostgreSQL search queries.

Verify:

- Exact part-number matching.
- Partial part-number matching.
- Partial description matching.
- Case-insensitive matching.
- Deterministic ordering.
- Exact-match prioritisation.
- Pagination.
- Empty search behaviour.
- No-result behaviour.
- Maximum search length.
- Invalid page handling.
- Excessively large page handling.

Verify that `%`, `_` and backslash are treated according to the documented literal search behaviour.

Review parameterised queries and SQL construction.

Ensure user input is never concatenated into executable SQL.

Add missing real PostgreSQL tests for SQL injection-like search inputs.

Examples for local test execution include:

```text
' OR 1=1 --
' UNION SELECT NULL --
'; SELECT 1; --
%%
__
O'Reilly
```

Verify that these inputs cannot bypass search conditions, expose unauthorised data or alter database records.

Do not use destructive SQL injection payloads.

## 18. Pricing correctness

Review the existing authoritative pricing implementation.

Verify:

- Bronze discount is 10%.
- Silver discount is 15%.
- Gold discount is 20%.
- Integer cents are used for monetary storage and calculations.
- The final payable amount is rounded correctly.
- Unsupported price levels are rejected.
- Invalid monetary values are rejected.
- Prices are displayed in euros.
- Prices exclude VAT.
- Zero-price products are handled consistently.

Use independently calculated expected values.

Examples:

| List price | Bronze | Silver | Gold |
|---:|---:|---:|---:|
| €0.00 | €0.00 | €0.00 | €0.00 |
| €9.95 | €8.96 | €8.46 | €7.96 |
| €14.20 | €12.78 | €12.07 | €11.36 |
| €48.50 | €43.65 | €41.23 | €38.80 |
| €100.00 | €90.00 | €85.00 | €80.00 |
| €112.00 | €100.80 | €95.20 | €89.60 |
| €265.00 | €238.50 | €225.25 | €212.00 |

Review rounding at half-cent boundaries.

Verify safe behaviour at the maximum supported database price.

Do not calculate expected test values by invoking the same production function being tested.

## 19. Staff customer management review

Verify that the staff customer management implementation supports:

- Customer listing.
- Business-name search.
- Price-level filtering.
- Pagination.
- Current price-level display.
- Price-level selection.
- Explicit confirmation.
- Cancellation.
- Successful update feedback.
- Safe failure feedback.

Review server-side validation of customer identifiers and proposed price levels.

Verify that unsupported price levels and arbitrary discounts are rejected.

Verify that unexpected request fields cannot modify:

- Customer business name.
- User role.
- Password hash.
- Associated account identifiers.
- Unrelated customer information.

Review request-origin and CSRF protection for state-changing operations.

Verify that no-op updates do not unnecessarily modify database records.

Verify that successful updates affect only the intended customer.

## 20. Concurrent price-level updates

Review the existing optimistic concurrency mechanism.

Determine whether it uses:

- Expected previous price level.
- Modification timestamp.
- Record version.
- Another concurrency mechanism.

Use real PostgreSQL integration tests to verify that two competing updates cannot both succeed when they are based on the same outdated state.

If the implementation compares only the previous price level, identify the ABA limitation.

Do not claim that comparing the expected price level detects all intervening changes.

If a reliable record version or timestamp can resolve this without significant complexity, propose the improvement in the findings report.

Otherwise, document the limitation.

## 21. Audit trail verification

Inspect the actual database schema, migrations and customer price-level update service.

The published README previously stated that price-level audit history was not implemented.

Determine whether this remains accurate.

If audit history exists, identify:

- Actual database table name.
- Actual column names.
- Relevant migration.
- Audit insertion code.
- Transaction boundaries.
- Staff-only retrieval mechanism, if present.

Verify that a genuine price-level change creates exactly one audit record containing:

- Affected customer.
- Authoritative previous price level.
- New price level.
- Authenticated staff identity.
- Change timestamp.

Verify that cancelled, unchanged, rejected and failed operations do not create successful-change audit records.

Use real PostgreSQL integration tests to verify that the customer update and audit insertion succeed or fail together.

Verify that customers cannot retrieve staff audit records.

If the audit trail is missing, report this as an optional enhancement requiring a decision.

Do not automatically implement a new audit framework.

Do not reconstruct historical audit records for changes that occurred before auditing was introduced.

## 22. Cross-feature integration tests

Add missing tests that exercise interactions between completed features.

Prioritise these workflows.

### Workflow A — Import and search

1. Staff imports a valid new product.
2. Customer searches for the product.
3. Correct discounted price is returned.
4. Correct stock availability is returned.

### Workflow B — Catalogue update

1. Existing product is searchable.
2. Staff imports an updated list price and stock quantity.
3. Customer repeats the search.
4. Updated discounted price is returned.
5. Updated stock availability is returned.

### Workflow C — Customer price-level change

1. Customer receives Bronze pricing.
2. Staff changes the customer to Gold.
3. The same authenticated customer searches again.
4. Gold pricing is returned.
5. Other customers' assigned pricing remains unchanged.
6. Product list prices remain unchanged.

### Workflow D — Rejected import

1. Existing product is searchable.
2. Staff attempts to import an invalid update.
3. Invalid record is rejected.
4. Customer continues to receive the original valid price and availability.

### Workflow E — Unauthorised mutation

1. Authenticate as a customer.
2. Attempt a direct staff-only price-level update or import operation.
3. Request is rejected.
4. Database state remains unchanged.

### Workflow F — Transaction failure

1. Begin a controlled database operation in the isolated test environment.
2. Trigger a failure during the operation.
3. Verify that no partial business changes are committed.

Use actual application services and PostgreSQL where practical.

Distinguish service-level integration tests from full browser end-to-end tests.

## 23. General security review

Inspect the application for relevant OWASP-style security risks.

Prioritise:

- Broken access control.
- Authentication failures.
- SQL injection.
- Cross-site scripting.
- Cross-site request forgery.
- Sensitive information exposure.
- Security misconfiguration.
- Vulnerable dependencies.
- Mass assignment.
- Insecure direct object references.
- Excessive resource consumption.
- Unsafe error handling.

Review user-controlled text rendering, including product descriptions and customer business names.

Verify that imported text cannot become executable HTML or JavaScript.

Review unsafe uses of `dangerouslySetInnerHTML`, raw SQL and string interpolation.

Review state-changing operations and origin validation.

Verify that GET requests do not perform unintended database mutations.

Review logging for accidental exposure of:

- Passwords.
- Password hashes.
- Session tokens.
- Authentication secrets.
- Database credentials.
- Sensitive request bodies.

Do not introduce an enterprise-scale security framework.

Report findings with evidence and realistic severity.

Do not claim that this review constitutes a comprehensive penetration test or professional security certification.

## 24. Dependency review

Inspect direct and transitive dependencies.

Run the appropriate pnpm dependency audit commands, including:

```powershell
pnpm audit
pnpm audit --prod
```

Review:

- Reported vulnerabilities.
- Affected dependency paths.
- Production versus development exposure.
- Existing dependency overrides.
- Available compatible fixes.

Investigate why existing overrides were introduced.

Do not remove overrides without understanding their purpose.

Do not automatically upgrade every dependency to its latest major version.

Do not apply forceful dependency fixes that may break the application.

Propose targeted compatible updates for relevant vulnerabilities.

Re-run the complete verification suite after approved dependency changes.

Record actual audit results and distinguish unresolved vulnerabilities from false positives or non-applicable findings.

## 25. Public repository and secret review

The GitHub repository is public.

Review `.gitignore`, tracked files and relevant Git history for accidentally committed secrets.

Check for:

- `.env` files.
- Actual database passwords.
- Auth.js secrets.
- Signing secrets.
- API keys.
- Personal access tokens.
- Private keys.
- Database dumps.
- Sensitive logs.
- Local development artefacts.

Do not print discovered secret values in the findings report.

Report only the affected file, commit and type of secret.

If a real secret has been committed, recommend immediate rotation and appropriate repository-history remediation.

Do not rewrite Git history automatically.

Verify that documented demonstration credentials are clearly identified as development-only.

Review whether IntelliJ-specific files, including `MotorFactors.iml`, need to be tracked.

Review whether the development seed is safely restricted to development or explicitly authorised demonstration environments.

## 26. Fresh installation and reproducibility

Review the README installation instructions against the actual repository.

Verify that a developer can:

1. Clone the repository.
2. Install the required Node.js and pnpm versions.
3. Install dependencies using the committed lockfile.
4. Create local environment configuration.
5. Generate a suitable authentication secret.
6. Start PostgreSQL using Docker Compose.
7. Apply committed database migrations.
8. Seed demonstration data.
9. Start the application.
10. Authenticate using documented demonstration accounts.
11. Run unit tests.
12. Configure and run integration tests.

Use a clean checkout and isolated database where practical.

Do not destroy or overwrite the existing development environment.

A fresh installation should normally apply committed migrations rather than generate new migrations.

Verify whether `pnpm install --frozen-lockfile` succeeds.

Identify missing setup instructions and configuration assumptions.

Review local development and production-mode startup behaviour.

Do not claim that a fresh installation has been tested unless it has actually been performed.

## 27. Continuous integration

Determine whether a GitHub Actions workflow already exists.

If not, propose a small CI workflow as an optional enhancement.

The workflow should use:

- Node.js 22.
- The pinned pnpm version.
- The committed lockfile.
- Dependency installation with frozen lockfile.
- Linting.
- Type checking.
- Unit tests.
- Production build.

Where practical, include PostgreSQL 16 integration tests using an isolated CI service database.

Do not introduce deployment automation.

Do not require external paid services.

Do not expose real credentials.

Keep the workflow simple and understandable.

Do not implement CI until I approve the Stage A findings.

## 28. Browser-level verification

Identify the most important manual end-to-end browser tests.

Include:

- Staff and customer login.
- Logout and protected-route access.
- Opposite-role route access.
- CSV preview and confirmation.
- Invalid CSV handling.
- Customer product search.
- Customer-specific pricing.
- Out-of-stock product display.
- Staff price-level changes.
- Updated pricing without customer reauthentication.
- Customer account isolation.
- Audit history access, if implemented.
- Safe error handling.
- Responsive layout and basic accessibility.

Use separate browser sessions for different authenticated users.

Inspect browser network responses for sensitive data exposure.

If browser automation is already available, reuse it.

Do not introduce a large Playwright or Cypress test suite solely for this assessment.

Provide a concise manual verification checklist for tests that cannot be automated within the remaining time.

## 29. Code quality and maintainability

Review the code for:

- Unnecessary duplication.
- Excessively complex functions.
- Repeated business rules.
- Unsafe type assertions.
- Unnecessary use of `any`.
- Dead code.
- Unused imports.
- Unused dependencies.
- Unnecessary abstractions.
- Inconsistent naming.
- Inconsistent error handling.
- Unresolved TODO comments.
- Outdated placeholder text.

Preserve the existing architecture where it is working correctly.

Do not undertake a broad stylistic rewrite.

Prioritise readability, correctness and explainability.

Any refactoring must have a clear benefit and preserve existing behaviour.

## 30. Documentation and evidence

Create a concise review report at:

```text
docs/phase-6-review.md
```

Include:

- Reviewed repository state and commit identifier.
- Baseline verification results.
- Requirements traceability matrix.
- Existing test inventory.
- Code coverage findings.
- Security findings.
- Data integrity findings.
- Integration test gaps.
- Dependency audit results.
- Installation and reproducibility findings.
- Documentation inconsistencies.
- Prioritised recommendations.
- Outstanding manual verification requirements.

For each finding, include:

- Unique finding identifier.
- Severity.
- Affected file and function.
- Evidence.
- Potential impact.
- Recommended correction.
- Suggested verification.
- Whether it is mandatory or optional.

Use the following severity categories:

- Critical: Serious confirmed security or data integrity failure.
- High: Important business, security or reliability weakness.
- Medium: Meaningful limitation or maintainability concern.
- Low: Minor improvement or documentation issue.
- Informational: Observation or future enhancement.

Distinguish confirmed defects from suspected risks and unverified behaviour.

Do not invent findings.

Do not invent AI mistakes or claim that I personally performed tests I have not performed.

Update the development log with actual review and implementation outcomes.

Do not prepare the final client email or assessment reflection yet.

## 31. Final verification after approved corrections

After Stage B has been approved and completed, execute the applicable commands:

```powershell
pnpm lint
pnpm typecheck
pnpm test
pnpm test:coverage
pnpm test:integration
pnpm build
pnpm audit
pnpm audit --prod
```

Report actual results.

Include:

- Original test count.
- Final unit test count.
- Final integration test count.
- Passing tests.
- Failing tests.
- Skipped tests.
- Coverage results.
- Lint results.
- Type-check results.
- Build results.
- Dependency audit results.
- Outstanding limitations.

Do not combine skipped tests with passing tests.

Do not report database integration tests as successful if no real test database was available.

## 32. Development constraints

- Preserve all working functionality.
- Preserve the existing development database.
- Never delete the PostgreSQL persistent volume.
- Never run destructive tests against development or production data.
- Do not change existing database credentials.
- Do not introduce unnecessary dependencies.
- Do not suppress errors.
- Do not weaken existing security controls.
- Do not rewrite large portions of working code without justification.
- Do not create Git commits automatically.
- Do not push changes automatically.
- Do not rewrite Git history.
- Do not implement unrelated features.
- Do not inflate test counts through duplicated tests.
- Do not claim that passing tests guarantee complete security.

Prioritise mandatory assessment functionality and meaningful verification.

## 33. Immediate instruction

Begin with Stage A only.

Inspect the repository, establish the baseline, review the existing tests and identify the most important omissions.

Produce the prioritised findings report and a proposed corrective implementation plan.

Do not modify application source code, database schema, dependencies or existing tests until I have reviewed and approved your findings.

Stop and wait for my instructions before proceeding to Stage B.