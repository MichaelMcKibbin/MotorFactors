# Development log

## Initial application scaffolding

### Significant AI prompts

- Requested an initial, reviewable framework for the Ballykeel Motor Factors trade portal, with the full requirements recorded in `ballykeel_initial_prompt.md`.

### AI-generated changes

- Added the Next.js App Router application, responsive layout, public landing page, login placeholder and staff/trade placeholder routes.
- Added PostgreSQL/Drizzle schema, migration configuration, repeatable development seed, sample CSV, environment template and Docker Compose configuration.
- Added unit and guarded integration-test configurations, package scripts, Git exclusions and setup documentation.

### Developer review and validation

- Automated checks run in the available environment: `corepack pnpm lint`, `corepack pnpm typecheck`, `corepack pnpm test` (one smoke test passed), and `corepack pnpm build` all passed.
- `docker compose config --quiet` passed with a temporary local validation password, and `corepack pnpm db:generate` generated the initial migration without connecting to a database.
- The integration database guard accepted a local `_test` URL and rejected a non-local database URL as expected.
- After Docker became available, PostgreSQL 16 started healthy, `pnpm db:migrate` applied the generated migration, and `pnpm db:seed` completed twice. Database verification showed exactly four users, three customers and five parts; all stored password hashes had a bcrypt prefix.
- The available runtime is Node.js 24.13.0, while this project targets Node.js 22.x. Commands emitted the expected engine warning; the Node.js 22 runtime itself was not available for verification.
- No independent developer review has been performed as part of this scaffolding task.

### Problems encountered

- Node.js 22 is not installed in the current environment.
- The seed initially used top-level await, which `tsx` compiled as CommonJS with the current TypeScript configuration.

### Corrective actions

- Replaced the seed's top-level await with an explicitly handled promise; the seed then completed successfully and remained repeatable.
- Kept the Node.js 22 requirement in `package.json` and proceeded with non-destructive checks under Node.js 24.13.0; runtime compatibility still needs confirmation on Node.js 22.

### Architectural decisions

- Kept a single Next.js application and used its App Router instead of introducing a separate backend service.
- Stored prices as integer cents and constrained user-role/customer-account consistency in PostgreSQL.
- Kept placeholder pages data-free and made login submission unavailable until authentication is implemented.
- Isolated integration tests behind a separate test configuration that requires a test database URL ending in `_test`.

### Outstanding tasks

- Verify on the required Node.js 22 runtime.
- Implement authentication, authorization and the later assessment functionality in separate phases.

## Phase 2: authentication and authorization

### Significant implementation decisions

- Added Auth.js v5 (`next-auth` 5.0.0-beta.30) with its Credentials provider and the existing PostgreSQL users/customers tables. No competing authentication library, migration or schema change was needed.
- Reused `bcryptjs` to verify the seed's bcrypt password hashes. Email input is trimmed and lower-cased; errors shown to users do not reveal whether an account exists.
- Configured encrypted JWT sessions with an eight-hour maximum age and Auth.js cookie, SameSite and CSRF protections. Session identity contains only user ID, display name, role and customer account ID.
- Added server-only identity and role helpers. The current role and customer relationship are re-read from PostgreSQL, and customer account pages select only the authenticated customer's account.
- Added role-specific route layouts, authenticated navigation and logout. Customer and staff features not included in Phase 2 remain placeholders.

### Additional session persistence observation during final manual verification

The developer observed that an authenticated user remained signed in after closing the browser, stopping the application, restarting the application and reopening the browser.

Inspection of `src/auth.ts` confirmed the JWT session strategy and an Auth.js `maxAge` of eight hours. The observed behaviour is consistent with persistent cookie-based JWT authentication and is not considered an implementation defect. Session renewal and expiry were not tested; this configuration was not verified as an absolute lifetime or inactivity timeout.

Persistent sessions may present additional security considerations in environments where computers are shared between staff members or trade customers.

A decision was made to retain the existing authentication configuration for the assessment and document the behaviour and associated limitations.

Configurable inactivity timeouts, absolute session lifetimes, role-specific session policies, server-side session revocation and reauthentication for sensitive operations are potential future security enhancements.

### Dependencies and files changed

- Added `next-auth`; reused existing `bcryptjs`, Zod, Drizzle and PostgreSQL dependencies.
- Added Auth.js configuration and handler route, credentials and authorization helpers, login/sign-out actions, role layouts, and an accessible login form.
- Updated the root navigation, staff/customer dashboards, customer account view and related styles. Added authentication unit tests.
- Updated `.env.example`, `README.md` and this development log. No seed data or database schema was changed.
- Added `AUTH_SECRET` to the local ignored `.env` because it was not configured; generated it locally without recording its value. Added a blank placeholder and generation instructions to `.env.example`.

### Problems and corrective actions

- The first TypeScript check found an asynchronous root layout declaration issue, a token claim needing a runtime type guard, and a missing helper import. Corrected these and reran the type check successfully.
- The available runtime is Node.js 24.13.0 although the project targets Node.js 22.x. Checks completed under Node.js 24 with the package engine warning; Node.js 22 verification remains outstanding.

### Verification performed

- `pnpm lint`: passed with no ESLint warnings or errors (Next.js notes that `next lint` is deprecated).
- `pnpm typecheck`: passed.
- `pnpm test`: passed, 11 tests across two files.
- `pnpm build`: passed.
- Read-only verification against the existing local PostgreSQL database authenticated all four seeded accounts using the configured development password: 4/4 passed. No seed or data mutation was run.
- HTTP checks against the production server returned redirects to `/login` for unauthenticated `/staff` and `/trade` requests (307); `/login` returned 200.
- Dedicated integration tests were not run because `TEST_DATABASE_URL` is not configured. A full browser sign-in/sign-out and role-switch flow still needs manual verification.

### Outstanding issues and security limitations

- Verify on Node.js 22 and perform the documented browser checks for sign-in, role-specific redirects, customer account display, and sign-out.
- Login rate limiting, account lockout, MFA, password recovery, audit logging and cross-device JWT session revocation are not implemented.

## Dependency advisory remediation

- Updated `drizzle-orm` to 0.45.2, `next-auth` to 5.0.0-beta.32 (`@auth/core` resolves to 0.41.3), `papaparse` to 5.7.1, `postcss` to 8.5.34, and `vitest` to 4.1.12.
- Updated Zod to 4.6.7 and applied pnpm overrides for `postcss` 8.5.34, `esbuild` 0.28.2, and `glob` 14.0.6 to patch advisories found in transitive dependencies as well.
- The reported Next.js cache advisory does not affect the installed Next.js 15.5.29 release; the advisory's affected range starts in Next.js 16. No schema, seed data, or application behavior was intentionally changed.
- `pnpm audit` reports no known vulnerabilities. Lint, typecheck, unit tests (11 passed), and production build all pass after the upgrades.
- The available runtime remains Node.js 24.13.0 rather than the project's targeted Node.js 22.x.

## Phase 3: CSV product import

### Implementation decisions

- Reused Papa Parse, Zod, Drizzle and the existing authentication helpers; no dependencies, database tables, migrations or seed changes were added. Preserved the project-specific Node.js 22 configuration.
- Added server-side bounded upload handling, UTF-8/CSV validation, exact string-based decimal-to-cents conversion, duplicate detection and paginated preview reporting. Record numbers count data records, not physical lines.
- Added a staff-only upload page and independently authorized import endpoint. The original file is resubmitted and revalidated for confirmation; a 15-minute HMAC-signed token binds its hash, staff identity and catalogue snapshot.
- Confirmation rechecks staff privileges, locks the parts table against concurrent writers and verifies the relevant snapshot inside the transaction. Valid changes are applied in batches with an upsert; unchanged and rejected records are excluded and missing products are never deleted.
- Updated the staff dashboard and styles, README, CSV samples, and added parser, preview, token, endpoint and service tests. The original `parts.csv` was preserved. The already-staged `parts-update.csv` was replaced with the requested focused demonstration after user approval.

### Problems and corrective actions

- The first typecheck identified a BigInt literal incompatible with the existing TypeScript target; changed the range check to bounded, safe integer comparisons.
- The original sample contained 14 rejected records, not the initial test's expected 11; corrected the expectation after inspecting the actual duplicate and invalid records.
- One typecheck ran concurrently with the Next.js build and observed transient missing generated type files; rerunning it after the build passed.

### Verification and limitations

- `pnpm lint`, `pnpm typecheck`, `pnpm test` and `pnpm build` passed using the configured Node.js 22.24.0 runtime. The unit suite includes authentication tests and 52 total tests; all sample files are exercised.
- No dedicated `TEST_DATABASE_URL` or existing local test database was available, so PostgreSQL integration, real transaction rollback, concurrent writers, and full browser import flows were not exercised. Service tests use simulated persistence and do not prove PostgreSQL transaction semantics. No development data was imported or modified.
- A preview reduces but cannot eliminate incorrect business data. Price-change thresholds, import history, audit trails, rollback of completed imports and approval workflows remain outside this phase.

## Phase 4: customer product search and pricing

### Decisions and changes

- Added server-only pricing and search modules, search validation, a dynamic customer search page with loading/error states, dashboard text and responsive search styling. Updated the README and added pricing, validation, authorization and service tests.
- No dependencies, schema migrations, seed changes or Node.js runtime changes were needed. The search queries the same parts table as the staff CSV importer.
- Each search uses `getCurrentCustomer()` to recheck the authenticated database user, account and current price level. Search inputs cannot supply an account, price level or discount. The client receives only part number, description, discounted integer cents and availability.
- Price levels are centralized: Bronze 10%, Silver 15%, Gold 20%. Calculations use integer cents and round the final payable price half-up. Search uses parameterized PostgreSQL `ILIKE` with escaped wildcard characters, exact part-number matches first, stable database ordering and pages of 20.
- Customer-specific pages are explicitly dynamic. Empty searches do not query products; page numbers are limited to 50,001 to bound offsets.

### Verification

- `pnpm lint`, `pnpm typecheck`, `pnpm test` and `pnpm build` passed on Node.js 22.24.0. The suite contains 121 tests including existing authentication and CSV import tests.
- A temporary, read-only local PostgreSQL check exercised real catalogue search, safe result fields, case-insensitive terms and literal `%`, `_`, backslash, apostrophe and SQL-like input. The temporary test was removed.
- HTTP checks against the production build verified anonymous and staff redirects and authenticated searches for all three seeded customer accounts. Their returned prices differed despite forged price-level/customer query parameters; raw price and stock field names were absent from the returned HTML.
- The first HTTP attempt encountered Auth.js `UntrustedHost` in local production mode; setting `AUTH_URL` to the local server URL for the verification process resolved this without changing stored configuration. A subsequent verification script needed its euro-sign regular expression adjusted for the Windows console encoding.

### Limitations

- The HTTP checks do not replace browser-level accessibility, pagination and cache verification. No dedicated `TEST_DATABASE_URL` was configured; data freshness after actual imports or account-level changes and concurrency were not tested against an isolated database.
- Leading-wildcard searches may need a different indexing approach as the catalogue grows. Phase 5 price-level management and other later-phase features remain unimplemented.

### SQL Injection and Search Input Verification

Manual security testing was performed against the customer product search functionality using a range of SQL injection-like inputs, including conditional bypass attempts, UNION statements, SQL comment markers, quotation marks and wildcard characters.

All tested inputs were handled correctly.

The results provide practical evidence that the search functionality handles potentially malicious input appropriately. However, successful manual testing alone does not constitute a comprehensive security assessment. Parameterised queries and server-side input validation remain essential security controls.

## Phase 5: staff customer price-level management

### Decisions and changes

- Replaced the staff customer placeholder with a dynamic, staff-authorized listing, combined literal business-name search and price-level filtering, stable database ordering and 20-record pagination. Added loading and safe error states, the dashboard link text and responsive form styling.
- Added inline selection and explicit confirmation, with discounts obtained from the existing server-side pricing rules. A protected, same-origin API validates a strict UUID/expected-level/new-level payload and independently rechecks the current staff identity before database access.
- The database update changes only the price level and modification timestamp. It is conditional on the expected previous level; stale requests and no-op changes do not update a row. This protects against ordinary concurrent changes but cannot detect an intervening change back to the original level (ABA).
- The existing customer account lookup re-reads the current price level on each request. The account page now shows the corresponding discount and is explicitly dynamic; search remains dynamic. No product prices are persisted per customer.
- Created `src/lib/customer-management/`, the staff price-level API route, customer editing and feedback components, and three unit-test files. Updated the staff customer page, staff dashboard, customer account page, styles and README. No dependencies, schema migrations, seed changes or database-backed audit trail were added.

### Verification and limitations

- `pnpm lint`, `pnpm typecheck`, `pnpm test` and `pnpm build` passed on the configured Node.js runtime. The unit suite contains 175 tests across 12 files. Service tests simulate database responses and inspect the generated conditional SQL; they do not prove PostgreSQL concurrency behavior.
- Read-only production HTTP checks against the existing local database verified staff search/filter and literal wildcard behavior, anonymous and customer redirects, a forbidden customer update attempt, rejection of an unsupported staff update, and the customer account's current level and discount. No customer data was changed.
- A misplaced JSX closing tag initially failed lint and build; it was corrected. An initial HTTP assertion looked for contiguous discount text in React's raw HTML and failed because React inserts markup; checking the rendered text instead passed.
- No dedicated `TEST_DATABASE_URL` was configured. Actual successful updates, already-authenticated customer pricing after a change, real concurrent writers and browser interactions remain to be verified against an isolated test database. Price-level audit history is not implemented. The expected-level concurrency check cannot detect ABA changes, and these checks are not a comprehensive security audit.

## Phase 6 Stage A: review and baseline

- Reviewed repository state at `2ac7c5142b7676461cfabc257853ecc13ea6f5c4` and recorded findings, traceability, test inventory and a proposed plan in `docs/phase-6-review.md`. The pre-existing staged and unstaged changes to `docs/phase_6_instructions.md` were preserved.
- On the configured Node.js 22.24.0 and pnpm 10.28.2, lint, typecheck and build passed; unit tests passed 175/175 across 12 files, with no failures or skips. Next.js warned that `next lint` is deprecated. Full and production `pnpm audit` reported no known vulnerabilities.
- `pnpm test:integration` failed because no integration test files exist. Synthetic, nonconnecting probes of the setup guard showed it accepts equivalent application/test database destinations when local host aliases or the explicit default port differ. No database was reset or modified.
- An offline, lockfile-only frozen install check passed; this was not a fresh installation. Docker reported the PostgreSQL 16 service healthy. Browser tests, migrations on an empty test database and real PostgreSQL integration tests were not performed.
- Stage A found that price-level audit history is not implemented. Corrective code, tests, dependencies and schema changes await developer approval; this review is not a penetration test.

## Phase 6 Stage B: corrective implementation

- Strengthened and unit-tested the isolated integration database guard, added a separate disposable PostgreSQL 16 Compose service, and added real PostgreSQL integration tests. The connected database/user are checked before migrations and fixture cleanup; the development server rejected the test-only credentials.
- Added a non-destructive customer version and transactional price-level audit history, staff-only recent history, strict version preconditions and real competing-writer, ABA and audit rollback tests. Generated and reviewed `drizzle/0001_short_mother_askani.sql`; both migrations were applied to a newly recreated isolated test database, not development.
- Added the Vitest 4.1.12 coverage provider, corrected README setup, protected the demo seed with explicit opt-in and insert-only behaviour, added a fixed dummy bcrypt comparison and a safe global error boundary, and configured a minimal GitHub Actions workflow. CI and browser flows were not run.
- Final checks: Node 22.24.0; pnpm 10.28.2; lint, typecheck, unit tests (209 passed across 15 files), coverage and build passed. Integration tests passed twice (13/13 each) against the fresh isolated PostgreSQL database. Both dependency audits reported no known vulnerabilities. Unit-only coverage: statements 57.10%, branches 49.48%, functions 45.45%, lines 56.12%.
- During implementation, a PowerShell dotenv command initially failed due to quoting before starting the test container; correcting the quoting resolved it. A global error unit test initially failed with the classic JSX transform; enabling automatic JSX resolved it. An integration timestamp assertion initially assumed postgres.js returned a `Date`; parsing its raw value fixed the test. A later integration run concurrent with the build exceeded Vitest's default five-second timeout for the two bcrypt-heavy seed subprocesses; bounded subprocess and test timeouts were added before repeating the suite.
- A read-only check showed the new version column and audit table are not present in the development database; no development migration, reset or seed was performed. A before/after development data snapshot was not taken. Manual browser and clean-checkout installation verification, deployment security controls and a hosted CI run remain outstanding. Full finding-by-finding status and caveats are in `phase-6-review.md`.

## Phase 7B: documentation and submission preparation

- Updated the README with setup, architecture, demo accounts and walkthrough, current verification, CI and limitations; added `key-prompts.md` with labelled historical extracts. Preserved the existing client response and added an M013 reference to the existing developer reflection.
- Local verification on Node 22.24.0 and pnpm 10.28.2: lint, typecheck, unit tests (209/209 across 15 files), coverage and build passed. Unit-only coverage: 57.10% statements, 49.48% branches, 45.45% functions and 56.12% lines. Full and production audits reported no known vulnerabilities. An initial scripted production-audit invocation passed its arguments incorrectly; the separately invoked `pnpm audit --prod` passed.
- Hosted GitHub Actions run 48992357441 for commit `b130897` succeeded, including 209 unit tests and 13 PostgreSQL integration tests. Integration tests were not rerun locally in this phase. The hosted run does not include the current uncommitted documentation.
- A read-only development schema query found `customers.version` and `customer_price_level_history` present. This checks those objects, not the migration journal or complete schema; no development migration, seed or reset was run in Phase 7B.
- Documentation links and tracked sensitive-looking filenames were checked without printing secrets. Manual browser verification, a local clean-checkout installation and production security readiness remain outstanding. The assessment's actual development duration has not been confirmed.