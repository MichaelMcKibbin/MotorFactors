# AI-Assisted Development — Mistakes and Lessons Learned

## Introduction

AI coding assistants were used to accelerate implementation, testing,
documentation and review of the Ballykeel Trade Portal. Their output was not
assumed correct: it required code inspection, automated checks, database
verification and, where available, manual HTTP testing. The responsible
developer remains accountable for understanding and reviewing the result.

This is a living record of the evidence available at repository commit
`7254f5481ed892044fe95d6142ee60d0a4a001de` and the available development
conversation. It includes environmental problems, verification gaps and
intentional trade-offs as well as implementation mistakes; attribution to an
individual is avoided where the evidence does not establish it. Severity is
relative to this small assessment, not an incident classification.

**Evidence limits:** the development log records several early failures but
not their exact source, diagnostic text or intermediate fixes. Those entries
are described conceptually, not reconstructed as original code. Historical
verification results below are reported from the log and Phase 6 review;
they were not rerun for this documentation task. Manual browser coverage
remained outstanding in the latest recorded Phase 6 verification.

## Summary of Findings

| ID | Development phase | Mistake or issue | Category | Impact | Status |
|---|---|---|---|---|---|
| M001 | Scaffolding | Top-level `await` in CommonJS seed execution | Runtime compatibility | Seed initially failed | Resolved |
| M002 | Scaffolding–Phase 3 | Checks initially used Node 24 rather than target Node 22 | Configuration | Target compatibility was not established | Resolved |
| M003 | Phase 2 | Asynchronous root layout declaration | Type safety | Initial typecheck failed | Resolved |
| M004 | Phase 2 | Session token claim lacked a runtime guard | Type safety | Initial typecheck failed; untrusted claim required validation | Resolved |
| M005 | Phase 2 | Missing authentication helper import | Implementation error | Initial typecheck failed | Resolved |
| M006 | Phase 3 | BigInt literal incompatible with TypeScript target | Runtime compatibility | Initial typecheck failed | Resolved |
| M007 | Phase 3 | Incorrect expected CSV rejection count | Testing error | Misleading failing test | Resolved |
| M008 | Phase 3 | Typecheck and build competed for generated files | Configuration | Transient verification failure | Resolved |
| M009 | Phase 4 | Auth.js `UntrustedHost` in local production check | Configuration | Initial HTTP check failed | Resolved |
| M010 | Phase 4 | Euro-symbol assertion affected by console encoding | Testing error | HTTP verification script needed correction | Resolved |
| M011 | Phase 5 | Misplaced JSX closing tag | Implementation error | Lint and build failed | Resolved |
| M012 | Phase 5 | Assertion assumed contiguous text in raw React HTML | Testing error | False verification failure | Resolved |
| M013 | Phase 6 | Integration guard compared unnormalised destinations | Operational safety | Potential application data loss | Resolved |
| M014 | Phase 6 | Mocked transactions without persistent PostgreSQL tests | Testing error | Unverified rollback and concurrency | Partially resolved |
| M015 | Phase 5–6 | Expected-level concurrency missed ABA changes | Data integrity | Potential stale overwrite | Resolved |
| M016 | Scaffolding–Phase 6 | Repeatable seed could overwrite existing data | Operational safety | Potential data and account changes | Resolved |
| M017 | Phase 5–6 | Optional price-level audit history assumed but absent | Incomplete implementation | No history of earlier changes | Resolved |
| M018 | Phase 2–6 | Unknown-account timing difference and missing throttling | Security weakness | Potential enumeration and password guessing | Partially resolved |
| M019 | Phase 6 | Database outage broke signed-in root layout | Configuration | Public page returned an error | Partially resolved |
| M020 | Phase 6B | Vitest JSX transform differed from application build | Testing error | New error-page test failed | Resolved |
| M021 | Phase 6B | Raw PostgreSQL timestamp assumed to be a `Date` | Testing error | Integration assertion failed | Resolved |
| M022 | Phase 6B | Seed integration test exceeded default timeout | Testing error | Intermittent test failure under load | Resolved |
| M023 | Phase 6B | PowerShell quoting broke dotenv command | Configuration | Test setup command failed before container start | Resolved |
| M024 | After Phase 6B | Application queried a migration not yet applied locally | Configuration | Manage Customers failed | Resolved Manually - DB Migration  |
| M025 | Phase 3–6 | Log overstated sample CSV test coverage | Documentation inconsistency | Misleading evidence | Resolved |

## Detailed Findings

### M001 — Seed used top-level `await` in a CommonJS execution path

**Development phase:** Scaffolding  
**Category:** Runtime compatibility  
**Severity:** Low  
**Status:** Resolved  
**Affected files or components:** [`src/db/seed.ts`](../src/db/seed.ts), `tsx`

#### Problem

The initial seed could not execute because it used top-level `await`.

#### Original implementation or assumption

The log records that the seed used top-level `await`; the exact uncommitted
source is not available. Top-level `await` requires an ES module-capable
execution path, but this invocation was compiled as CommonJS.

#### Root cause

The chosen syntax was incompatible with the module format produced by `tsx`
under the project's then-current configuration, rather than a PostgreSQL
failure.

#### Potential impact

The initial seed failed to run; demonstration data could not be initialised
until corrected. No data loss was reported.

#### Detection

The scaffolding development log records the failure during seed execution.

#### Corrective action

The seed was wrapped in an asynchronous function and its returned promise
explicitly handled. The current `seedDatabase` also closes its connection in
`finally`.

#### Verification

The log records two successful seed runs and a database check of four users,
three customers and five parts, with bcrypt-prefixed password hashes. This
was historical local verification, not a new execution.

#### Lessons learned

TypeScript syntax support, module format and the actual runtime invocation
must agree.

#### Prevention

Run the real package script early under the intended runtime and module
configuration.

#### Evidence

[`development-log.md`: initial scaffolding](development-log.md);
[`seed.ts`](../src/db/seed.ts); initial scaffolding commit `a872cb9`.

### M002 — Initial checks used the wrong Node.js major version

**Development phase:** Scaffolding–Phase 3  
**Category:** Configuration  
**Severity:** Low  
**Status:** Resolved  
**Affected files or components:** [`package.json`](../package.json),
[`pnpm-workspace.yaml`](../pnpm-workspace.yaml)

#### Problem

The initial environment had Node 24.13.0 while the project required Node 22.

#### Original implementation or assumption

Checks could be run under Node 24, but its engine warning reflected the
package's `>=22 <23` requirement. This was an environment mismatch; the
evidence does not attribute it to a particular person or assistant.

#### Root cause

The available runtime did not match the project's declared supported major
version. Success on a newer runtime does not establish behaviour on Node 22.

#### Potential impact

An application or dependency might work locally yet fail on the assessment's
target runtime.

#### Detection

The package engine warning and the scaffolding log identified the mismatch.

#### Corrective action

Commit `814b6c3` added the pnpm workspace's Node 22.24.0 runtime selection.

#### Verification

The Phase 3 and Phase 6 logs record checks using Node 22.24.0; Phase 6
recorded `pnpm node --version` as `v22.24.0`.

#### Lessons learned

Use the required execution environment when drawing compatibility conclusions.

#### Prevention

Pin and verify the runtime and package manager in local development and CI.

#### Evidence

[`development-log.md`](development-log.md);
[`pnpm-workspace.yaml`](../pnpm-workspace.yaml); commit `814b6c3`.

### M003 — Root layout asynchronous declaration failed typechecking

**Development phase:** Phase 2  
**Category:** Type safety  
**Severity:** Low  
**Status:** Resolved  
**Affected files or components:** [`src/app/layout.tsx`](../src/app/layout.tsx)

#### Problem

The first authentication typecheck reported an asynchronous root-layout
declaration issue.

#### Original implementation or assumption

The intermediate declaration and exact compiler diagnostic were not
preserved. The layout needed to await server-side identity retrieval.

#### Root cause

The log establishes an async declaration problem, but not the exact
syntactic mistake; a more specific cause cannot be established.

#### Potential impact

Typechecking failed before the authentication change could be considered
complete.

#### Detection

The first Phase 2 TypeScript check reported the issue.

#### Corrective action

The declaration was corrected; the current `RootLayout` is async and awaits
`getCurrentUser()`.

#### Verification

The log records a successful subsequent typecheck and production build.

#### Lessons learned

Server components that await data need valid asynchronous declarations.

#### Prevention

Typecheck after integrating server-side logic into shared layouts.

#### Evidence

[`development-log.md`: Phase 2](development-log.md);
[`layout.tsx`](../src/app/layout.tsx).

### M004 — Session token claim needed runtime validation

**Development phase:** Phase 2  
**Category:** Type safety  
**Severity:** Low  
**Status:** Resolved  
**Affected files or components:** [`src/auth.ts`](../src/auth.ts)

#### Problem

The initial authentication typecheck found a token claim that needed a
runtime type guard.

#### Original implementation or assumption

The exact rejected intermediate code and compiler message are unavailable.
Static TypeScript declarations do not validate values read at runtime.

#### Root cause

A claim from a token boundary required narrowing before it could safely be
used as a supported application role or account identifier.

#### Potential impact

The recorded impact was a typecheck failure. Without appropriate runtime
validation, an unexpected claim could also produce incorrect identity data.

#### Detection

The Phase 2 TypeScript check identified the missing guard.

#### Corrective action

The current Auth.js callbacks use `isUserRole` and check
`typeof token.customerAccountId === "string"` before using claims.

#### Verification

The log records a passing typecheck after correction. The current
[`auth.test.ts`](../tests/unit/auth.test.ts) tests role handling, but does not
by itself establish full Auth.js cookie behaviour.

#### Lessons learned

Compile-time types and runtime validation address different boundaries.

#### Prevention

Treat session claims and external inputs as untrusted until narrowed.

#### Evidence

[`development-log.md`: Phase 2](development-log.md);
[`src/auth.ts`](../src/auth.ts).

### M005 — Authentication helper import was missing

**Development phase:** Phase 2  
**Category:** Implementation error  
**Severity:** Low  
**Status:** Resolved  
**Affected files or components:** Phase 2 authentication code

#### Problem

An initial authentication implementation referred to a helper without the
required import.

#### Original implementation or assumption

The log does not identify the helper or preserve the exact failing source.

#### Root cause

A symbol used by the implementation was not available in its module scope.

#### Potential impact

Typechecking failed; the change was not ready to build.

#### Detection

The Phase 2 TypeScript check caught the missing import.

#### Corrective action

The missing import was added according to the log.

#### Verification

The subsequent typecheck and build passed, as recorded in Phase 2.

#### Lessons learned

Generated edits need the same dependency and symbol checks as hand-written
changes.

#### Prevention

Run typechecking after integrating related files.

#### Evidence

[`development-log.md`: Phase 2 problems and corrective actions](development-log.md).

### M006 — BigInt literal conflicted with the TypeScript target

**Development phase:** Phase 3  
**Category:** Runtime compatibility  
**Severity:** Low  
**Status:** Resolved  
**Affected files or components:** [`src/lib/import/csv.ts`](../src/lib/import/csv.ts),
[`tsconfig.json`](../tsconfig.json)

#### Problem

The initial CSV currency range check used a BigInt literal and failed
typechecking under the configured ES2017 target.

#### Original implementation or assumption

The original expression is not preserved. BigInt can represent arbitrary
integers exactly and is a plausible choice for avoiding overflow during
currency validation; the record does not establish the author's actual
motivation.

#### Root cause

TypeScript does not permit BigInt literals when targeting versions below
ES2020, regardless of the runtime's possible BigInt support.

#### Potential impact

The import code could not pass the build's typecheck.

#### Detection

The first Phase 3 typecheck identified the incompatible literal.

#### Corrective action

`withinIntegerRange` strips leading zeroes, checks the digit length and
compares against PostgreSQL's signed 32-bit maximum. Prices are converted
from validated decimal strings to integer cents, not floating-point euro
arithmetic.

#### Verification

Phase 3 checks passed; [`product-import.test.ts`](../tests/unit/product-import.test.ts)
includes exact cents and maximum/overflow cases.

#### Lessons learned

Choose arithmetic that is both exact for the supported bounds and compatible
with the configured compilation target.

#### Prevention

Check target constraints and test the smallest relevant boundaries early.

#### Evidence

[`development-log.md`: Phase 3](development-log.md);
[`csv.ts`](../src/lib/import/csv.ts).

### M007 — CSV rejection test expected the wrong count

**Development phase:** Phase 3  
**Category:** Testing error  
**Severity:** Low  
**Status:** Resolved  
**Affected files or components:** [`sample-data/parts.csv`](../sample-data/parts.csv),
[`product-import.test.ts`](../tests/unit/product-import.test.ts)

#### Problem

A test initially expected 11 rejected records; inspection established 14.

#### Original implementation or assumption

The expected value did not account correctly for all invalid rows and every
occurrence of normalised duplicate part numbers. Invalid and duplicate
conditions can overlap.

#### Root cause

The test oracle did not fully reflect the documented policy that all
occurrences of a duplicate are excluded. The exact initial calculation is
not preserved.

#### Potential impact

The incorrect expectation produced a failing test and could have prompted an
incorrect change to working validation.

#### Detection

The Phase 3 log reports inspection of the original sample's duplicate and
invalid records.

#### Corrective action

The expected count was changed to 14 after inspecting the sample and policy,
not merely because the implementation returned that value.

#### Verification

The current sample test asserts 14; the Phase 3 and Phase 6 logs report
passing unit suites. The record does not preserve a row-by-row independent
tally, so the precise historical counting procedure cannot be reproduced.

#### Lessons learned

A test can be wrong even when it fails; its expected result needs an
independent basis.

#### Prevention

Prepare hand-checked fixtures with explicit row classifications, including
overlapping errors.

#### Evidence

[`development-log.md`: Phase 3](development-log.md);
[`product-import.test.ts`](../tests/unit/product-import.test.ts);
[`csv.ts`](../src/lib/import/csv.ts).

### M008 — Concurrent build and typecheck interfered

**Development phase:** Phase 3  
**Category:** Configuration  
**Severity:** Low  
**Status:** Resolved  
**Affected files or components:** Next.js generated types, `pnpm typecheck`

#### Problem

A typecheck reported missing generated Next.js type files while a production
build was running concurrently.

#### Original implementation or assumption

The checks were started together despite sharing `.next` generated output.
The exact missing filenames are not recorded.

#### Root cause

The logged explanation is that build generation and typechecking overlapped,
making generated files temporarily unavailable.

#### Potential impact

The observed transient failure could be mistaken for an application type
defect.

#### Detection

The Phase 3 verification run exposed the missing generated files.

#### Corrective action

The typecheck was rerun after the build rather than concurrently with it.

#### Verification

The rerun passed, as recorded in the Phase 3 log.

#### Lessons learned

Nominally read-only checks can depend on shared generated state.

#### Prevention

Run dependent build and type checks sequentially, or isolate their outputs.

#### Evidence

[`development-log.md`: Phase 3](development-log.md);
[`tsconfig.json`](../tsconfig.json).

### M009 — Auth.js rejected an untrusted local production host

**Development phase:** Phase 4  
**Category:** Configuration  
**Severity:** Low  
**Status:** Resolved  
**Affected files or components:** Auth.js production-mode HTTP verification

#### Problem

The first local production-mode HTTP verification encountered `UntrustedHost`.

#### Original implementation or assumption

The local verification process was started without the appropriate trusted
canonical `AUTH_URL`.

#### Root cause

Auth.js validates host/origin information to avoid trusting arbitrary host
headers. The local production configuration did not establish the expected
host for that run.

#### Potential impact

The HTTP check initially failed; no authentication bypass was reported.

#### Detection

The Phase 4 HTTP verification produced the Auth.js error.

#### Corrective action

The verification process was supplied with the local server's `AUTH_URL`;
stored configuration was not changed. Indiscriminately disabling host
validation would weaken a security control.

#### Verification

The log records subsequent successful authenticated and role-redirect HTTP
checks. It does not establish deployment proxy configuration.

#### Lessons learned

Production-mode host trust must be configured for the actual environment.

#### Prevention

Document canonical HTTPS origins and trusted proxy handling before deployment.

#### Evidence

[`development-log.md`: Phase 4](development-log.md);
[`README.md`](../README.md).

### M010 — Euro-symbol assertion depended on Windows console encoding

**Development phase:** Phase 4  
**Category:** Testing error  
**Severity:** Low  
**Status:** Resolved  
**Affected files or components:** Temporary HTTP verification script

#### Problem

A verification script's euro-symbol regular expression needed adjustment
for the Windows console encoding.

#### Original implementation or assumption

The exact script and regular expression were temporary and are not
available. Its output handling assumed a different representation of the
euro symbol.

#### Root cause

The log attributes the mismatch to console encoding; it does not record
the precise byte sequence or script change.

#### Potential impact

The verification assertion could fail despite correct displayed pricing;
this is not evidence that the pricing calculation was wrong.

#### Detection

The Phase 4 production HTTP verification exposed the assertion issue.

#### Corrective action

The euro-sign regular expression was adjusted for that verification
environment.

#### Verification

The log records successful subsequent HTTP checks; the temporary script
was not retained.

#### Lessons learned

Distinguish transport, terminal encoding and rendered application content.

#### Prevention

Use explicit UTF-8 and assert structured or decoded response values.

#### Evidence

[`development-log.md`: Phase 4 verification](development-log.md).

### M011 — Misplaced JSX closing tag broke checks

**Development phase:** Phase 5  
**Category:** Implementation error  
**Severity:** Low  
**Status:** Resolved  
**Affected files or components:** Customer price-level management UI

#### Problem

A misplaced JSX closing tag caused lint and production-build failures.

#### Original implementation or assumption

The exact uncommitted malformed JSX is unavailable; the log identifies the
closing-tag placement as the issue.

#### Root cause

The JSX element structure did not parse correctly.

#### Potential impact

The application could not pass lint or build until corrected.

#### Detection

Phase 5 linting and build checks reported the error.

#### Corrective action

The JSX structure was corrected.

#### Verification

The Phase 5 log records successful lint, typecheck, unit tests and build
after correction.

#### Lessons learned

Small UI edits can introduce syntax errors independent of business logic.

#### Prevention

Compile and lint incrementally after coherent UI changes.

#### Evidence

[`development-log.md`: Phase 5 verification](development-log.md);
[`staff customer page`](../src/app/staff/customers/page.tsx).

### M012 — Raw HTML assertion did not match rendered text

**Development phase:** Phase 5  
**Category:** Testing error  
**Severity:** Low  
**Status:** Resolved  
**Affected files or components:** Temporary customer-management HTTP check

#### Problem

An HTTP assertion expected discount text as a contiguous raw HTML string,
but React's markup separated the text.

#### Original implementation or assumption

The assertion treated the serialised HTML as though it were the same as
visible text. The exact temporary assertion is not preserved.

#### Root cause

HTML markup and React's serialization can separate adjacent pieces of text
even when the rendered text is meaningful.

#### Potential impact

The check gave a false negative; it did not demonstrate a pricing defect.

#### Detection

The Phase 5 HTTP check failed until its raw HTML assumption was examined.

#### Corrective action

The verification was changed to check rendered text instead.

#### Verification

The log records that the adjusted HTTP assertion passed; it was not a full
browser accessibility or interaction test.

#### Lessons learned

Tests should assert user-observable behaviour without unnecessarily
depending on framework serialization details.

#### Prevention

Use DOM text extraction or browser-level assertions when visible text is
the intended contract.

#### Evidence

[`development-log.md`: Phase 5 verification](development-log.md).

### M013 — Integration safety guard compared URL strings, not equivalent destinations

**Development phase:** Phase 6  
**Category:** Operational safety  
**Severity:** High  
**Status:** Resolved  
**Affected files or components:** Historical `tests/integration/setup.ts`;
current [`database-safety.ts`](../tests/integration/database-safety.ts)

#### Problem

The original test database guard could accept the same database represented
using different localhost aliases or implicit versus explicit port 5432.

#### Original implementation or assumption

Commit `2ac7c51` compared hostname, port and path literally:

```typescript
developmentDatabase.hostname === testDatabase.hostname &&
developmentDatabase.port === testDatabase.port &&
developmentDatabase.pathname === testDatabase.pathname
```

Different strings were implicitly treated as different destinations, even
when they could reach the same local database.

#### Root cause

Equivalent loopback aliases and default ports were not normalised before
comparison. Credentials alone cannot establish database separation.

#### Potential impact

Destructive fixtures could have affected application data if the
application database also met the test-name convention. **No application
data loss was observed.**

#### Detection

Stage A used synthetic, nonconnecting URL probes and reproduced acceptance
of equivalent aliases and default-port representations.

#### Corrective action

The current guard requires explicit local test and application URLs, a
dedicated database name and separate username, rejects ambiguous query
options, and treats permitted loopback hosts and default ports equivalently.
A separate disposable PostgreSQL instance and credentials add another
layer. The integration suite checks the connected database and user before
migrations or fixture cleanup.

#### Verification

Stage B recorded 19 passing guard tests, production-mode rejection, and the
development server rejecting the disposable test credentials. Real tests ran
against the separate PostgreSQL 16 instance. Privileged configuration or
port forwarding can still undermine infrastructure isolation.

#### Lessons learned

Database safety must be layered and based on effective destinations, not
superficially different connection strings.

#### Prevention

Test aliases and ambiguous options without connecting before enabling
destructive fixtures; use separate instances and least-privilege accounts.

#### Evidence

[`phase-6-review.md`: F1 and Stage B](phase-6-review.md);
[`database-safety.ts`](../tests/integration/database-safety.ts);
[`application.test.ts`](../tests/integration/application.test.ts);
[`compose.test.yaml`](../compose.test.yaml); commits `2ac7c51`, `7254f54`.

### M014 — Passing mocked tests did not prove PostgreSQL rollback

**Development phase:** Phase 6  
**Category:** Testing error  
**Severity:** High  
**Status:** Partially resolved  
**Affected files or components:** [`import-service.test.ts`](../tests/unit/import-service.test.ts),
[`application.test.ts`](../tests/integration/application.test.ts)

#### Problem

At Stage A, 175 unit tests passed, but no persistent real PostgreSQL
integration test files existed.

#### Original implementation or assumption

Some unit tests simulated database writes and transaction rollback. Mocking
is useful for testing service branches, but a simulated transaction can
only demonstrate the behaviour of that simulation.

#### Root cause

The suite lacked durable database-backed tests for constraints, rollback,
locking and cross-feature interactions.

#### Potential impact

Passing tests could create unwarranted confidence in atomicity or real
concurrency. No actual transaction failure was established by the mock.

#### Detection

Stage A test inventory and `pnpm test:integration` revealed no integration
test files; the command exited with a no-files failure.

#### Corrective action

Stage B added isolated PostgreSQL tests. A test-only trigger fails the 501st
insert, after an earlier batch, to check real transaction rollback.
Competing imports and customer updates are also exercised.

#### Verification

The recorded Stage B suite passed 13 tests twice. The Auth.js identity
boundary is mocked; these are service/route integration tests, not browser
end-to-end tests. Full browser and deployment verification remain outstanding.

#### Lessons learned

Test count and mocked behaviour are not substitutes for verification of
database semantics.

#### Prevention

Pair focused unit tests with isolated integration tests for critical
transaction and access-control boundaries.

#### Evidence

[`phase-6-review.md`: F2–F3](phase-6-review.md);
[`application.test.ts`](../tests/integration/application.test.ts).

### M015 — Expected-level concurrency missed the ABA case

**Development phase:** Phase 5–6  
**Category:** Data integrity  
**Severity:** Medium  
**Status:** Resolved  
**Affected files or components:** [`customer-management/server.ts`](../src/lib/customer-management/server.ts)

#### Problem

The original price-level update checked the expected previous level, but
could not identify every intervening change.

#### Original implementation or assumption

The Phase 5 implementation conditionally matched the customer ID and
`expectedLevel`. A Bronze → Gold → Bronze cycle leaves Bronze matching the
old request, even though the record changed twice.

#### Root cause

Comparing a mutable value cannot distinguish the original state from a
later identical value: the ABA problem.

#### Potential impact

An old staff confirmation could overwrite a later decision. This was a
documented limitation; no actual stale overwrite was reported.

#### Detection

The Phase 5 log identified the limitation; Stage A confirmed it in the
service and conditional query.

#### Corrective action

Stage B added `customers.version`. The transaction locks and reads the
authoritative row, matches ID and `expectedVersion` in the update, and
increments the version when a real change occurs.

#### Verification

Real PostgreSQL integration tests exercise competing updates and the ABA
sequence. Future writers must also increment the version; the database does
not enforce that invariant with a general trigger.

#### Lessons learned

A current value is not a reliable history of intervening changes.

#### Prevention

Use an atomic version precondition and test both competing writers and ABA.

#### Evidence

[`phase-6-review.md`: F5](phase-6-review.md);
[`server.ts`](../src/lib/customer-management/server.ts);
[`application.test.ts`](../tests/integration/application.test.ts);
commits `2ac7c51`, `7254f54`.

### M016 — Development seed was repeatable but overwrote existing data

**Development phase:** Scaffolding–Phase 6  
**Category:** Operational safety  
**Severity:** Medium  
**Status:** Resolved  
**Affected files or components:** [`seed.ts`](../src/db/seed.ts),
[`seed-safety.ts`](../src/db/seed-safety.ts)

#### Problem

The original seed upserted demonstration users, customers and parts,
potentially resetting existing passwords, roles, levels, prices and stock.

#### Original implementation or assumption

The main guard rejected `NODE_ENV=production`; that variable alone cannot
prove that a connection points to a safe database. Repeatability did not
mean preservation of existing data.

#### Root cause

Upserts deliberately updated existing records, while environment mode was
used as the principal safety boundary.

#### Potential impact

A misconfigured invocation could overwrite data or introduce known demo
credentials. No existing application data damage was observed.

#### Detection

Stage A inspected `seed.ts` and documented the upsert behaviour in F8.

#### Corrective action

The current seed requires explicit `ALLOW_DEMO_SEED=true`, rejects
production and unsafe/ambiguous targets, inserts missing records without
overwriting existing ones, and rejects conflicting demo identities in a
transaction. It is not a general reset tool.

#### Verification

Stage B records unit safety tests and isolated PostgreSQL seed repeatability
and conflict tests; no revised seed was run against development during
Stage B. Target validation is not a substitute for deployment controls.

#### Lessons learned

An idempotent seed can still be destructive; defaults should preserve data.

#### Prevention

Separate insert-only seeding from explicitly authorised reset operations.

#### Evidence

[`phase-6-review.md`: F8](phase-6-review.md);
[`seed-safety.test.ts`](../tests/unit/seed-safety.test.ts);
[`application.test.ts`](../tests/integration/application.test.ts).

### M017 — Optional price-level audit history was not actually implemented

**Development phase:** Phase 5–6  
**Category:** Incomplete implementation  
**Severity:** Informational  
**Status:** Resolved  
**Affected files or components:** [`schema.ts`](../src/db/schema.ts),
[`customer-management/server.ts`](../src/lib/customer-management/server.ts)

#### Problem

Earlier discussions considered a price-level audit trail, but Stage A
established that none existed.

#### Original implementation or assumption

An `updated_at` timestamp records a last modification time; it does not
identify the actor, previous level or earlier changes. The original
assessment did not require a separate audit trail.

#### Root cause

An optional enhancement must be checked against actual schema, migrations
and mutation code rather than inferred from a discussion or phase label.

#### Potential impact

Earlier changes cannot be reconstructed reliably. This was not a failure of
the original mandatory requirements.

#### Detection

Stage A inspected the schema, migration and `changeCustomerPriceLevel` and
found no history table or insertion.

#### Corrective action

The approved Stage B added `customer_price_level_history` and inserts a
record in the same transaction as the versioned customer update. Staff-only
retrieval shows recent changes; no old events were fabricated.

#### Verification

PostgreSQL tests verify actor, previous/new values and rollback when audit
insertion fails. The history is not tamper-proof against database
administrators; browser verification remains outstanding.

#### Lessons learned

A timestamp and an audit history are different features; requested work
must be traced to implementation.

#### Prevention

Verify schema, transaction boundaries and retrieval authorisation before
claiming an enhancement exists.

#### Evidence

[`phase-6-review.md`: F10](phase-6-review.md);
[`0001_short_mother_askani.sql`](../drizzle/0001_short_mother_askani.sql);
[`application.test.ts`](../tests/integration/application.test.ts).

### M018 — Generic login errors did not remove timing and guessing risks

**Development phase:** Phase 2–6  
**Category:** Security weakness  
**Severity:** Medium  
**Status:** Partially resolved  
**Affected files or components:** [`credentials.ts`](../src/lib/auth/credentials.ts)

#### Problem

Unknown accounts previously returned before bcrypt verification; known
accounts performed password comparison. Login throttling was absent.

#### Original implementation or assumption

Generic failure messages avoid directly disclosing account existence, but
different work on each path can still affect response timing.

#### Root cause

The authentication path depended on whether the lookup found a record;
there was no application-level login rate limit.

#### Potential impact

Timing may aid account enumeration and unrestricted attempts may facilitate
password guessing. No timing attack or exploitation was demonstrated.

#### Detection

Stage A source review identified the different control flow and missing
rate limiting.

#### Corrective action

Stage B added a fixed cost-12 dummy bcrypt hash for unknown users, while
ensuring an unknown user cannot authenticate even if the comparison matches.

#### Verification

[`auth.test.ts`](../tests/unit/auth.test.ts) tests both verification paths;
Stage B's unit suite passed. Timing equality is not guaranteed. Rate
limiting, lockout, MFA, password recovery and cross-device revocation remain
production-readiness limitations.

#### Lessons learned

Uniform messages alone do not eliminate information leaks or brute-force
risk.

#### Prevention

Review failure paths and deploy proportionate rate limiting and monitoring.

#### Evidence

[`phase-6-review.md`: F4](phase-6-review.md);
[`credentials.ts`](../src/lib/auth/credentials.ts).

### M019 — Database outage prevented signed-in root layout rendering

**Development phase:** Phase 6  
**Category:** Configuration  
**Severity:** Medium  
**Status:** Partially resolved  
**Affected files or components:** [`layout.tsx`](../src/app/layout.tsx),
[`auth/server.ts`](../src/lib/auth/server.ts)

#### Problem

With Docker stopped, a signed-in request to `/` failed with PostgreSQL
`ECONNREFUSED` during `getCurrentUser`.

#### Original implementation or assumption

The root layout re-reads the session user's identity from PostgreSQL; even
public landing-page rendering therefore depends on the database for a
signed-in session.

#### Root cause

The database was unavailable, so identity could not be verified. This is
an infrastructure failure, not evidence that the credentials were invalid.

#### Potential impact

The observed page returned an application error; protected operations must
not treat unavailable identity checks as successful authentication.

#### Detection

The reported runtime stack identified `getCurrentUser` and `RootLayout`;
the user subsequently identified that Docker had not been started.

#### Corrective action

Starting PostgreSQL addresses that outage. Stage B added a generic global
error boundary and preserved fail-closed identity verification.

#### Verification

Stage B recorded a controlled lookup-failure test and safe error rendering
test. Public content still cannot render for a signed-in user whose identity
lookup fails, and the deployed/browser error path was not exercised.

#### Lessons learned

Distinguish an unavailable identity store from an unauthenticated user.

#### Prevention

Check service health and test unavailable dependencies without weakening
server-side authorisation.

#### Evidence

[`phase-6-review.md`: F9](phase-6-review.md);
[`global-error.tsx`](../src/app/global-error.tsx);
[`customer-search-auth.test.ts`](../tests/unit/customer-search-auth.test.ts).

### M020 — Vitest used a different JSX transform

**Development phase:** Phase 6B  
**Category:** Testing error  
**Severity:** Low  
**Status:** Resolved  
**Affected files or components:** [`vitest.config.ts`](../vitest.config.ts),
[`global-error.test.ts`](../tests/unit/global-error.test.ts)

#### Problem

The new global-error rendering test initially failed with
`ReferenceError: React is not defined`.

#### Original implementation or assumption

The application component used JSX while Vitest's initial transformation
used a classic JSX path that expected `React` in scope.

#### Root cause

The test transform did not match the automatic JSX assumptions used by the
application tooling.

#### Potential impact

The test failed even though this did not establish an application build
failure.

#### Detection

The focused Stage B unit test exposed the error.

#### Corrective action

Vitest's esbuild configuration was set to automatic JSX transformation.

#### Verification

The focused tests and later full unit suite passed according to the Stage B
log.

#### Lessons learned

Test tooling must interpret source code consistently with application
tooling.

#### Prevention

Exercise new component test paths early and compare transforms explicitly.

#### Evidence

[`phase-6-review.md`: Stage B verification](phase-6-review.md);
[`vitest.config.ts`](../vitest.config.ts).

### M021 — Integration assertion assumed a raw timestamp was a `Date`

**Development phase:** Phase 6B  
**Category:** Testing error  
**Severity:** Low  
**Status:** Resolved  
**Affected files or components:** [`application.test.ts`](../tests/integration/application.test.ts)

#### Problem

A timestamp assertion failed with
`TypeError: oldAfter.updated_at.getTime is not a function`.

#### Original implementation or assumption

The assertion assumed a raw postgres.js timestamp value was already a
JavaScript `Date`.

#### Root cause

The raw value returned in that query did not have a `getTime` method.

#### Potential impact

The integration test failed before establishing whether the modification
timestamp changed.

#### Detection

The first run against a freshly recreated test database exposed the error.

#### Corrective action

The assertion explicitly constructs `Date` values from the returned
timestamps before comparing them.

#### Verification

The isolated suite was subsequently run successfully twice, as recorded in
the Stage B review.

#### Lessons learned

Driver-level representations can differ from ORM-mapped application types.

#### Prevention

Verify the actual returned types and use independent assertions.

#### Evidence

[`development-log.md`: Phase 6B](development-log.md);
[`application.test.ts`](../tests/integration/application.test.ts).

### M022 — Seed integration test timed out under concurrent load

**Development phase:** Phase 6B  
**Category:** Testing error  
**Severity:** Low  
**Status:** Resolved  
**Affected files or components:** [`application.test.ts`](../tests/integration/application.test.ts)

#### Problem

A run concurrent with the build exceeded Vitest's default five-second
timeout during two bcrypt-heavy seed subprocesses.

#### Original implementation or assumption

The test relied on the default timeout despite intentionally running the
real cost-12 password hashing work twice.

#### Root cause

The recorded failure was a test timeout under concurrent load; it did not
establish a failed seed or business-rule defect.

#### Potential impact

The suite could fail intermittently on slower or busy machines.

#### Detection

The later Stage B integration run reported the timeout.

#### Corrective action

Bounded subprocess and test timeouts were added rather than removing the
real seed work or hiding errors.

#### Verification

The complete isolated integration suite subsequently passed twice; the log
records 13 passing tests on each run.

#### Lessons learned

Timeouts should match legitimate work while still bounding hangs.

#### Prevention

Avoid resource-heavy overlapping checks and set explicit justified timeouts.

#### Evidence

[`phase-6-review.md`: Stage B verification](phase-6-review.md);
[`application.test.ts`](../tests/integration/application.test.ts).

### M023 — PowerShell quoting broke a dotenv setup command

**Development phase:** Phase 6B  
**Category:** Configuration  
**Severity:** Low  
**Status:** Resolved  
**Affected files or components:** Temporary integration setup command

#### Problem

An attempt to read dotenv configuration from a PowerShell command failed
because the embedded Node expression was quoted incorrectly.

#### Original implementation or assumption

The first command produced a JavaScript syntax error; the exact temporary
command is not retained in the repository.

#### Root cause

Nested shell and JavaScript quoting altered the expression passed to Node.

#### Potential impact

Integration setup did not proceed; the test container had not yet started.
No database mutation was reported.

#### Detection

The Stage B command failed before container startup.

#### Corrective action

The command quoting was corrected before the isolated service was started.

#### Verification

The log records subsequent successful isolated database setup and test runs.

#### Lessons learned

Shell quoting is part of reproducible tooling, especially across Windows
and JavaScript command boundaries.

#### Prevention

Keep cross-shell commands simple and check failures before dependent steps.

#### Evidence

[`development-log.md`: Phase 6B](development-log.md).

### M024 — Development database lacked the new customer migration

**Development phase:** After Phase 6B  
**Category:** Configuration  
**Severity:** Medium  
**Status:** Identified — awaiting correction  
**Affected files or components:** [`0001_short_mother_askani.sql`](../drizzle/0001_short_mother_askani.sql),
[`customer-management/server.ts`](../src/lib/customer-management/server.ts)

#### Problem

A later Manage Customers request failed while selecting
`customers.version`.

#### Original implementation or assumption

Phase 6B deliberately applied migrations only to the isolated test
database and instructed the developer to review the SQL before applying it
to development. Running updated application code requires the matching
schema.

#### Root cause

A subsequent read-only check of the configured development database found
both `customers.version` and `customer_price_level_history` absent. The
query expected the new column.

#### Potential impact

The reported Manage Customers page failed; this is a schema deployment
mismatch, not evidence of data corruption.

#### Detection

The user reported the failed query; a read-only schema check in the
available conversation confirmed the missing objects.

#### Proposed corrective action

Review the non-destructive migration and run `pnpm db:migrate` against the
intended development database, then reload the page. Do not reset or reseed
the database.

#### Verification

Both migrations were previously tested on an isolated database. The
available record does not confirm that the developer subsequently applied
the migration or that the page was retested; current status must be
verified before marking this resolved.

#### Lessons learned

Successful migration testing in one environment does not migrate another.

#### Prevention

Make schema migration a clearly communicated deployment step and verify the
target database before applying changes.

#### Evidence

[`phase-6-review.md`: Stage B migration safeguards](phase-6-review.md);
available development conversation reporting the error and schema check.

### M025 — Development log overstated sample CSV coverage

**Development phase:** Phase 3–6  
**Category:** Documentation inconsistency  
**Severity:** Low  
**Status:** Resolved  
**Affected files or components:** [`development-log.md`](development-log.md),
[`product-import.test.ts`](../tests/unit/product-import.test.ts)

#### Problem

The Phase 3 log said all sample files were exercised, but the Stage A test
inventory found that `parts-additional-and-changed.csv` was not covered by
the sample test.

#### Original implementation or assumption

The broad verification statement exceeded the evidence in the checked-in
test suite.

#### Root cause

The sample inventory and assertions were not fully reconciled when the
earlier summary was written.

#### Potential impact

Readers could believe a particular demonstration file had been tested when
the persistent test did not exercise it.

#### Detection

Stage A reviewed each sample reference in the existing unit tests.

#### Corrective action

Stage B added an explicit test for the missing sample and documented the
historical discrepancy without rewriting the earlier log entry.

#### Verification

The current test references the sample; the Stage B unit suite passed.

#### Lessons learned

Verification claims need to match the actual scope of retained evidence.

#### Prevention

Cross-check inventories against test cases before making comprehensive
coverage claims.

#### Evidence

[`phase-6-review.md`: Stage B verification](phase-6-review.md);
[`product-import.test.ts`](../tests/unit/product-import.test.ts).

## Overall Lessons Learned

### AI-generated code requires independent verification

Plausible code can compile yet embody an incorrect destination comparison,
an incomplete concurrency assumption or an unsafe operational default.
Review the generated implementation and its actual execution environment,
not merely the assistant's explanation.

### Passing tests do not guarantee correctness

M007 shows that expected values can be wrong; M014 shows that a mock cannot
prove PostgreSQL rollback. Unit coverage and test counts are useful signals,
not proofs of security, database behaviour or browser correctness.

### Security and data integrity require layered controls

Server-side authorisation, database constraints, atomic transactions,
separate test instances, destination validation and fail-closed error paths
address different failure modes. No individual check replaces the others.

### Requirements must be traced to implementation

The optional audit trail was discussed but absent until verified and
implemented. Inspect schema, services, tests and documentation before
claiming a requirement or enhancement is complete.

### Small incremental changes improve reliability

Run lint, typechecking, targeted tests and reviewed migrations at
appropriate boundaries. Avoid concurrent commands that mutate shared
generated output, and verify database changes in an isolated environment
before applying them elsewhere.

### Developer accountability remains essential

The developer is responsible for understanding, reviewing, verifying and
maintaining AI-assisted work, including deciding how to address limitations
that remain after automated checks pass.
