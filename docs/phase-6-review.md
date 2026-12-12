# Phase 6 Stage A review

Review date: 2026-12-12. This is an investigation and proposed plan, not an
implementation or a security certification. Findings distinguish observed
behaviour, source-level evidence and work that remains unverified.

## Repository and baseline

- Reviewed `main` at `2ac7c5142b7676461cfabc257853ecc13ea6f5c4`. Before this
  report, `docs/phase_6_instructions.md` was staged as an empty new file and
  modified in the working tree (`AM`); it was not overwritten. The report
  reviews the working-tree instructions and committed application.
- `pnpm node --version`: **v22.24.0**; `pnpm --version`: **10.28.2**.
  `pnpm-workspace.yaml` selects Node 22.24.0.
- `pnpm lint`: passed, no ESLint warnings or errors. Next.js warns that
  `next lint` is deprecated and will be removed in Next.js 16.
- `pnpm typecheck`: passed.
- `pnpm test`: **12 files, 175 passed, 0 failed, 0 skipped**.
- `pnpm build`: passed; routes were reported as dynamically rendered.
- `pnpm test:integration`: **failed, exit 1: no test files found**. No real
  PostgreSQL integration tests were run. The guard was separately probed with
  synthetic URLs without connecting to a database (F1).
- `pnpm audit` and `pnpm audit --prod`: **no known vulnerabilities found**;
  both exited 0 on the review date. This is not a guarantee of security.
- `pnpm install --frozen-lockfile --offline --lockfile-only --ignore-scripts`
  passed. This checks lockfile consistency, **not** a fresh installation.
  `pnpm exec drizzle-kit check` passed; it did not prove that migrations can
  be applied to an empty database.
- Docker Compose reported the PostgreSQL 16 development service healthy. No
  database was reset, seeded, migrated or used for destructive tests.

The configured direct versions include Next.js 15.5.29, React 19.1.4,
Auth.js 5.0.0-beta.32, Drizzle ORM 0.45.2, Vitest 4.1.12 and TypeScript
5.9.3. TypeScript strict mode is enabled. `package.json` overrides esbuild,
glob and postcss; the development log identifies these as previous transitive
advisory remediations. Do not remove them without reassessing their paths and
advisories. No Next.js configuration or GitHub Actions workflow was found.

## Requirements traceability

The mandatory requirements below come from `docs/ballykeel_initial_prompt.md`.
“Source” means implementation exists, not that browser or PostgreSQL
behaviour has been verified in this review. U = database-free unit tests;
prior HTTP evidence is recorded in `docs/development-log.md` and was not
repeated in this stage.

| Requirement | Implementation | Existing evidence | Missing verification / status |
|---|---|---|---|
| Staff authentication | `src/auth.ts`, `authenticateCredentials`, `signInAction` | `auth.test.ts`; prior read-only authentication/HTTP checks | Actual login, cookie and logout browser flow; source + U |
| Customer authentication | Same credentials provider and `/login` | `auth.test.ts`; prior read-only authentication/HTTP checks | Browser session and expiry; source + U |
| Customer account isolation | `getCurrentUser`, `getCurrentCustomer`, `findCurrentCustomerAccount`, `trade/account/page.tsx` | `auth.test.ts`, `customer-search-auth.test.ts`; prior HTTP checks | Two real sessions, serialized responses and cache boundaries; source + U |
| Staff CSV upload | `staff/upload/import-form.tsx`, `api/staff/import/route.ts` | `import-route.test.ts`; UI source | Full browser upload and request-size limits; source + U |
| CSV validation / bad rows | `parseProductCsv`, `createPreview` | `product-import.test.ts`, sample CSVs | Remaining boundaries and real rejected-import effects; source + U |
| Product creation and updates | `confirmImport` in `src/lib/import/server.ts` | `import-service.test.ts` uses simulated persistence | Actual PostgreSQL writes, keys, timestamps and rollback; source + U |
| Customer search | `searchProducts`, `validateSearchParameters`, `trade/search/page.tsx` | `product-search*.test.ts`; prior read-only SQL/HTTP checks in log | Repeatable PostgreSQL query and browser coverage; source + U |
| Customer-specific price | `getCurrentCustomer`, `calculateTradePriceCents` | `pricing.test.ts`, `product-search-service.test.ts`; prior HTTP checks | Real price-level change followed by search in same session; source + U |
| Bronze 10% | `getDiscountPercentage`, `calculateTradePriceCents` | Independent expected values in `pricing.test.ts` | Real service/browser flow; source + U |
| Silver 15% | Same | Independent expected values including half-cent boundary | Real service/browser flow; source + U |
| Gold 20% | Same | Independent expected values, including max integer price | Real service/browser flow; source + U |
| Stock availability | `searchProducts`, `trade/search/page.tsx` | `product-search-service.test.ts`; prior HTTP checks | Real changes from import and browser out-of-stock display; source + U |
| Staff price-level changes | `changeCustomerPriceLevel`, price-level API and form | Validation, route and mocked service tests; prior unauthorized HTTP check | Actual mutation, competing writers, customer refresh; source + U |
| Automated tests | `vitest.config.ts`, `tests/unit` | 175 passed this review | Real integration and coverage gaps F1–F3 |
| Setup instructions | `README.md`, `compose.yaml`, `drizzle.config.ts` | Offline lockfile-only check and existing historical log | Fresh checkout, committed migrations, complete test DB instructions; F7 |
| Demonstration accounts | `src/db/seed.ts`, README | Source uses bcrypt and documents development-only accounts; earlier log records local checks | Fresh seed and browser login not repeated; seed safety F8 |

Optional enhancements present: CSV preview/confirmation (`createPreview`,
`createPreviewToken`, `confirmImport`), duplicate rejection (`parseProductCsv`),
transaction and catalogue locking (`confirmImport`), search pagination
(`searchProducts` and `listCustomers`), and expected-level optimistic
concurrency (`changeCustomerPriceLevel`). Their database semantics remain
unverified. **Price-level audit history is absent**, not a failed mandatory
requirement: there is no audit table in `src/db/schema.ts` or initial
migration, insertion in `changeCustomerPriceLevel`, or retrieval route.
The README correctly describes its absence; Phase 5.1 must not be assumed
implemented.

## Existing test inventory

All 12 unit test files were reviewed. Their main scopes are:

| Files | Coverage and limitations |
|---|---|
| `auth.test.ts`, `customer-search-auth.test.ts` | Real bcrypt with in-memory credential dependencies; role/account checks and forged session claims. No actual Auth.js cookie, browser logout or DB-backed identity lifecycle. |
| `product-import.test.ts` | CSV file/row validation, exact cents, duplicate policy, sample files, preview and token binding/expiry. No PostgreSQL. `parts-additional-and-changed.csv` is not exercised by this suite. |
| `import-route.test.ts`, `import-service.test.ts` | Route role/origin checks and original-file forwarding; simulated import/stale/write failure. The mock implements its own transaction rollback, so this does **not** prove PostgreSQL rollback or locking. |
| `product-search.test.ts`, `product-search-service.test.ts` | Input boundaries, literal wildcard escaping, safe mapping, tier prices and mocked freshness. The mocked query does not execute matching, ordering, pagination or SQL against PostgreSQL. |
| `pricing.test.ts` | Independent expected examples for all tiers, zeros, half-cent cases, invalid input and maximum supported price. No DB needed for these arithmetic checks. |
| `customer-management-validation.test.ts`, `customer-management-service.test.ts`, `customer-management-route.test.ts` | Strict inputs, authorization/origin, result codes, no-op/stale handling and conditional SQL shape. DB and service are mocked; a test named “service commits” only verifies the route's mocked response, not a database commit. |
| `smoke.test.ts` | Basic runner smoke test. |

Some assertions inspect generated SQL or mock calls; these are useful
structural checks but cannot replace behaviour against PostgreSQL. No obvious
duplicate suite warrants removal solely to reduce the count. No integration
test files exist. There are no audit tests because there is no audit feature.
Header-only CSV, request streaming boundaries, real repeated confirmation,
transaction failure, concurrent imports and real database constraints deserve
targeted tests rather than count-driven additions.

## Findings and proposed corrections

### F1 — High: integration database guard can mistake the application database for a test database

- **Evidence:** `tests/integration/setup.ts` compares host, port and path
  strings directly. In separate processes with synthetic URLs and no database
  connection, identical URLs were rejected, but the same `_test` database
  expressed as `localhost` versus `127.0.0.1`, or implicit versus explicit
  port 5432, was accepted. Missing URL, remote hostname, wrong suffix and
  `NODE_ENV=production` were rejected when the setup file was executed
  directly. The actual `pnpm test:integration` currently discovers no tests,
  so it never exercises the guard.
- **Impact:** if an application database itself ends in `_test`, aliasing can
  defeat the documented separation check; future destructive fixtures could
  affect application data. This is a confirmed guard defect, not evidence
  that any data was damaged. Other URL/connection options also require review.
- **Correction:** before adding destructive integration fixtures, make target
  identification fail closed, normalize local aliases and default ports, and
  explicitly require an independently configured development target for
  comparison or another robust isolation mechanism. Reject ambiguous connection
  options. Serialize shared-database suites and close connections.
- **Verify:** automated guard tests with aliases, ports, suffix, non-local
  targets, production mode and ambiguous URLs; prove tests reject the actual
  configured application database without printing credentials.
- **Classification:** mandatory safety prerequisite for integration testing.

### F2 — High: no repeatable real PostgreSQL integration coverage

- **Evidence:** `vitest.integration.config.ts` matches
  `tests/integration/**/*.test.ts`; only `tests/integration/setup.ts` exists.
  `pnpm test:integration` exits 1 with no tests. The transaction in
  `tests/unit/import-service.test.ts` is simulated, and
  `customer-management-service.test.ts` mocks the conditional update.
- **Impact:** migration completeness, constraints, imports, rollback,
  stale-state locking and actual concurrency have not been established by the
  current suite; passing unit tests cannot demonstrate these properties.
- **Correction:** after F1, provision a separate local `_test` database, apply
  committed migrations, use deterministic fixtures, and add a small set of
  real database tests for insert/update/unchanged/omitted records, mixed
  invalid records, rollback, stale/concurrent import and competing customer
  updates. Exercise schema constraints and close connections.
- **Verify:** execute twice against the isolated database, demonstrate rollback
  after a real multi-write failure and one winner for competing updates, and
  confirm the development database remains untouched.
- **Classification:** mandatory verification of assessment functionality.

### F3 — High: cross-feature and access-control behaviour lacks persistent end-to-end evidence

- **Evidence:** the route and service suites mock identity, database or
  downstream services. The development log records useful earlier read-only
  HTTP checks, but no real successful import/update or current browser run.
- **Impact:** the import-to-search, price-level-to-search, rejection and
  unauthorized-mutation workflows may fail despite individual unit tests.
  Browser payloads, cookies and caching cannot be established by source alone.
- **Correction:** add focused real-service/PostgreSQL workflows A–F from the
  phase instructions after F1; keep authentication boundaries explicit. Use
  manual browser checks for actual sessions and serialized network responses.
- **Verify:** assert correct tier price/stock after import and account change,
  unchanged other accounts/list price, rejected mutations and rollback.
- **Classification:** mandatory verification; browser automation is optional.

### F4 — Medium: login brute-force and account-enumeration exposure

- **Evidence:** `authenticateCredentials` returns immediately for an unknown
  email but runs bcrypt for a known one; no rate limiter or lockout is present
  in `src/auth.ts` or `src/app/actions/auth.ts`. UI errors are generic.
- **Impact:** password guessing is unconstrained by application controls;
  response timing **may** reveal account existence. Timing exploitability
  has not been measured and deployment controls are unknown.
- **Correction:** document production limitations; consider a dummy bcrypt
  comparison for absent accounts and a proportionate external or application
  rate limit before real deployment. Avoid building infrastructure solely
  for the assessment.
- **Verify:** compare unknown/known failure paths without exposing account
  details; test any adopted throttling and generic responses.
- **Classification:** mandatory security disclosure; production hardening is
  optional for this assessment.

### F5 — Medium: expected-level concurrency has an ABA limitation

- **Evidence:** `changeCustomerPriceLevel` updates conditionally on customer
  ID and expected `priceLevel`, not a version. The README already documents
  this. A Bronze → Gold → Bronze cycle can make an old Bronze preview appear
  current.
- **Impact:** a stale staff confirmation can overwrite a subsequent valid
  change after the value returns to its original level.
- **Correction:** retain and clearly explain this limitation, or, if approved,
  add a reliable version-based compare-and-swap with a small migration. Avoid
  relying on timestamp precision without testing its semantics.
- **Verify:** real PostgreSQL competing updates and an ABA sequence.
- **Classification:** optional enhancement; ordinary race verification is
  required under F2.

### F6 — Medium: coverage reporting and security-sensitive branch evidence absent

- **Evidence:** `vitest.config.ts` and `package.json` contain no coverage
  configuration, provider or `test:coverage` script; `.gitignore` already
  excludes `coverage/`. No coverage percentages were generated.
- **Impact:** unexecuted branches cannot be identified quantitatively; the
  175 passing tests do not establish completeness.
- **Correction:** after approval, add the Vitest 4.1.12-compatible
  `@vitest/coverage-v8` provider and terminal/HTML reports without excluding
  important code or imposing arbitrary thresholds.
- **Verify:** run coverage and inspect realistic uncovered authorization,
  validation and failure branches.
- **Classification:** optional tooling that supports required verification.

### F7 — Medium: fresh setup and integration procedure are incomplete

- **Evidence:** README setup tells new users to run `db:generate` before
  `db:migrate`; a fresh install should apply the committed migration rather
  than generate one. It describes `TEST_DATABASE_URL` and the suffix guard
  but not how to create, migrate, populate and safely run a separate test DB.
  The README's opening describes an “eventual” application despite implemented
  features. A clean checkout/install and empty-database migration were not run.
- **Impact:** setup is harder to reproduce and may generate unnecessary
  migration changes; users cannot follow a complete safe integration recipe.
- **Correction:** document frozen installation, secret generation, committed
  migration application, isolated test DB creation/configuration/migration,
  execution and teardown; distinguish later schema generation. Update status.
- **Verify:** follow the revised steps in a clean checkout and isolated DB
  without altering the existing development volume.
- **Classification:** mandatory setup documentation.

### F8 — Medium: seed protection relies on `NODE_ENV` and can overwrite seeded data

- **Evidence:** `src/db/seed.ts` refuses only `NODE_ENV=production` and
  upserts known accounts, resetting their passwords, roles and customer price
  levels, as well as seeded products. It accepts `DATABASE_URL` from the
  environment; this review did not execute it.
- **Impact:** an incorrectly configured non-production process pointed at a
  real database could overwrite data and introduce known development
  credentials. The README calls the seed repeatable but does not spell out
  all of these side effects.
- **Correction:** explicitly document the side effects and consider an
  explicit development-only opt-in and target validation; do not change
  credentials or seed existing data during this review.
- **Verify:** isolated tests for denied production/unsafe target and
  repeatability with intended fixture changes.
- **Classification:** mandatory operational warning; stronger guard is
  recommended before deployment.

### F9 — Medium: database outage affects public layout for a signed-in user

- **Evidence:** `RootLayout` calls `getCurrentUser`, which queries PostgreSQL
  whenever a session user ID exists. The reported localhost failure was a
  database `ECONNREFUSED` at this query while Docker was stopped.
- **Impact:** a user with an existing session gets a 500 even on the landing
  page when the database is unavailable; this is not evidence of an
  authorization bypass.
- **Correction:** consider an explicit safe unavailable/error experience
  while continuing to fail closed for protected operations; document starting
  Docker and checking its health. Do not silently treat DB errors as an
  authenticated success.
- **Verify:** stop only a disposable test DB and test public/protected routes
  with and without a session; restore it afterwards.
- **Classification:** recommended reliability improvement, not a new feature.

### F10 — Informational: no audit trail or CI workflow

- **Evidence:** schema and migration contain only `users`, `customers` and
  `parts`; the customer update has no audit insert. No `.github` workflow is
  tracked. README accurately says audit history is not implemented.
- **Impact:** no historical actor/change record; automated checks depend on
  local execution. Neither enhancement was an original mandatory requirement.
- **Correction:** decide separately whether a small atomic audit table and
  staff-only history justify their cost; do not fabricate historical events.
  Optionally add a simple Node 22/pinned pnpm CI workflow with frozen install,
  lint, typecheck, unit tests, build and an isolated PostgreSQL 16 service.
- **Verify:** if approved, test audit/update atomicity and access, and run CI
  without real secrets.
- **Classification:** optional.

## Security, isolation and database observations

- `users_email_unique`, `parts_part_number_unique`, PostgreSQL enums,
  non-negative integer checks, `users_customer_role_check`, required columns
  and the customer foreign key are present in both schema and the single
  committed migration. Their application to an empty DB and enforcement at
  runtime remain unverified. There are no audit foreign keys.
- Server-side identity is reloaded from the database, and layouts, services
  and mutation endpoints use role checks. Import and price-level POST routes
  compare origin and bound request bodies. Search uses parameterized Drizzle
  SQL and escapes `%`, `_` and backslash. React renders imported strings as
  text; no `dangerouslySetInnerHTML` was found in `src`.
- Customer search maps products to part number, description, trade-price
  cents and stock boolean; the page also intentionally displays the current
  customer's own business name and price level. Search/account pages are
  `force-dynamic` with `revalidate = 0`. Real network payloads and shared-cache
  behaviour remain browser/deployment checks. Fixed discounts and voluntary
  sharing mean prices can sometimes be inferred; access control cannot prevent
  all inference or sharing.
- Session maximum age is eight hours; Auth.js defaults are used for cookies
  and CSRF. Actual deployed TLS, proxy/origin handling, cookie attributes,
  logout, expiry and cross-device revocation were not verified. JWT logout
  clears the current browser session; no server-side cross-device revocation
  is implemented.
- The read-only security review found no confirmed exploitable vulnerability;
  F4 is a source-based risk and has not been demonstrated as an exploit.
  This review is not a penetration test.
- `.env` and coverage output are ignored. A historical filename check found
  no tracked `.env` other than the template, or tracked private-key/dump file
  by the checked extensions; this is not an exhaustive secret scan.
  Development credentials are explicitly identified as development-only.
  `MotorFactors.iml` is tracked despite IDE settings being ignored; decide
  whether it is useful to contributors. No history was rewritten.

## Access-control verification matrix

Source design: unauthenticated users are denied all listed protected
operations; staff are allowed staff operations and denied trade operations;
customers are allowed their own trade operations and denied staff operations.
The “denied” page behaviour is a redirect, while staff API denial is 403.

| Operation | Anonymous | Customer | Staff | Evidence / gap |
|---|---|---|---|---|
| Staff dashboard / customer listing | Denied | Denied | Allowed | Layout and `requireStaff`; mocked helper/list tests, prior read-only HTTP; direct browser matrix outstanding |
| CSV preview / confirmation | Denied | Denied | Allowed | POST route role tests with mocked identity/service; real direct requests outstanding |
| Price-level update | Denied | Denied | Allowed | POST route and service mock tests; real mutation outstanding |
| Staff audit history | N/A | N/A | N/A | Not implemented |
| Trade dashboard / search | Denied | Allowed | Denied | `requireCustomer`, mocked customer/search tests, prior HTTP checks; browser matrix outstanding |
| Customer account | Denied | Own account | Denied | `getCurrentCustomer` derives account from DB identity; two-session direct verification outstanding |

## Stage B proposal, subject to approval

1. Fix and test F1 before introducing any database-mutating test; decide how
   the dedicated test database is provisioned and guarded.
2. Apply the committed migration only to that database. Add a proportionate
   PostgreSQL integration suite for F2 and workflows A–F in F3, including
   real rollback, constraints, literal/injection-like search and concurrency.
3. Address confirmed defects exposed by those tests; document or agree on the
   ABA, seed, authentication and outage tradeoffs (F4–F9). Do not build an
   audit framework without a separate decision.
4. If approved, add compatible coverage tooling and improve setup
   documentation. CI and audit history are optional.
5. Stage C: run the complete specified suite and report actual passing,
   failing and skipped counts, coverage and unresolved limitations.

## Manual verification still required

Use separate staff and customer browser sessions and an isolated database:
login/logout and protected URL retries; opposite-role direct URLs and POSTs;
preview/cancel/confirm and invalid uploads; search including literal
wildcards and out-of-stock parts; compare the three tiers; change a customer
level and refresh without reauthentication while checking another account;
inspect network responses and cache headers for sensitive data; check error
feedback, keyboard use, responsive layout and basic accessibility. Check
audit history only if it is separately implemented. No browser tests were
performed during this Stage A review.
