# Ballykeel Trade Portal — AI-Generated Mistakes and Lessons Learned

## 1. Objective

Create a new Markdown document:

`docs/mistakes.md`

The purpose of this document is to record genuine mistakes, incorrect assumptions, implementation defects and testing problems encountered during the AI-assisted development of the Ballykeel Trade Portal.

This document should demonstrate:

- Critical evaluation of AI-generated code.
- Developer oversight and accountability.
- Technical troubleshooting and root-cause analysis.
- Security and data integrity awareness.
- The importance of independent verification.
- Lessons learned during AI-assisted software development.
- The limitations of AI coding assistants.

The document will form part of the project documentation and may be used as a reference during the technical assessment interview with Irish B2B software and systems company.

## 2. Sources of evidence

Review the following sources:

- `docs/development-log.md`
- `docs/phase-6-review.md`
- Original assessment requirements.
- Development phase instructions and prompts.
- Existing application source code.
- Database schema and migrations.
- Automated tests.
- Relevant Git commit history and code changes.
- Available development session history, where accessible.

Identify genuine problems encountered during development and their subsequent corrective actions.

Use actual filenames, function names, error messages and code examples wherever these can be established from available evidence.

Do not invent mistakes, error messages, code snippets, developer interventions or verification results.

Where historical code is unavailable, explain the problem conceptually rather than presenting reconstructed code as the original implementation.

## 3. Document structure

Use the following main headings:

# AI-Assisted Development — Mistakes and Lessons Learned

## Introduction

Briefly explain that AI coding assistants were used throughout development to accelerate implementation, testing, documentation and code review.

Explain that AI-generated output was not assumed to be correct and required verification through code inspection, automated testing, database checks and manual testing.

## Summary of Findings

Provide a summary table containing:

| ID | Development phase | Mistake or issue | Category | Impact | Status |
|---|---|---|---|---|---|

Assign each mistake a unique identifier, such as M001, M002 and M003.

Use appropriate categories, including:

- Implementation error.
- Incorrect technical assumption.
- Runtime compatibility.
- Type safety.
- Testing error.
- Security weakness.
- Data integrity.
- Configuration.
- Operational safety.
- Incomplete implementation.
- Documentation inconsistency.

Use appropriate status values:

- Resolved.
- Partially resolved.
- Identified — awaiting correction.
- Documented limitation.

## Detailed Findings

Create a separate subsection for each documented mistake.

Use the following consistent structure.

### M001 — Descriptive title

**Development phase:**  
**Category:**  
**Severity:**  
**Status:**  
**Affected files or components:**

#### Problem

Explain what went wrong and the circumstances in which the problem occurred.

#### Original implementation or assumption

Describe the incorrect implementation, reasoning or assumption.

Include a short code example where the original code can be recovered reliably.

#### Root cause

Explain the underlying technical reason for the problem.

Distinguish confirmed root causes from suspected causes.

#### Potential impact

Explain the actual or potential consequences, including:

- Build or runtime failure.
- Incorrect application behaviour.
- Security exposure.
- Data corruption or loss.
- Incorrect test results.
- Misleading verification evidence.
- Maintainability or deployment problems.

Do not exaggerate the impact.

Distinguish consequences that actually occurred from hypothetical consequences.

#### Detection

Explain how the problem was discovered.

Examples include:

- TypeScript compiler.
- ESLint.
- Production build.
- Automated unit test.
- PostgreSQL integration test.
- Manual browser testing.
- Database inspection.
- Developer code review.
- AI-assisted code review.
- Comparison against assessment requirements.

Identify who or what discovered the issue where supported by the evidence.

#### Corrective action

Describe the actual fix and explain why it resolves the underlying problem.

Include relevant corrected code snippets where available.

If the correction has not yet been implemented, label this section **Proposed corrective action**.

Do not describe proposed changes as completed work.

#### Verification

Explain how the correction was verified.

Identify relevant tests, commands and observed results.

If verification is incomplete, state what remains outstanding.

#### Lessons learned

Explain the broader software engineering lesson demonstrated by the mistake.

#### Prevention

Describe practical measures that could prevent similar mistakes in future projects.

#### Evidence

Reference relevant development log sections, source files, test files, review findings and Git commits where available.

## 4. Known mistakes and issues to investigate

At a minimum, investigate the following documented problems.

### 4.1 Seed script and top-level await

The initial database seed implementation used top-level `await`, which was incompatible with the CommonJS compilation configuration used by `tsx` in this project.

Explain:

- Why the implementation failed.
- The relationship between CommonJS, ES modules and top-level await.
- How explicit asynchronous function or promise handling resolved the issue.
- How successful seed execution was subsequently verified.

### 4.2 Node.js runtime compatibility

The initial development environment used Node.js 24 while the project explicitly targeted Node.js 22.

Explain:

- Why the package engine warning occurred.
- Why successful execution under Node.js 24 did not establish compatibility with Node.js 22.
- How the project-specific runtime configuration in `pnpm-workspace.yaml` addressed the discrepancy.
- How the intended runtime was subsequently verified.

Classify this as an environment or configuration issue unless there is evidence that it resulted directly from an AI-generated mistake.

### 4.3 Authentication implementation errors

The initial authentication implementation encountered:

- An asynchronous root layout declaration issue.
- A session token claim requiring a runtime type guard.
- A missing helper import.

Investigate each issue and document it separately where sufficient technical evidence exists.

Explain the distinction between TypeScript compile-time types and runtime validation where relevant.

### 4.4 BigInt and TypeScript compilation target

The initial CSV currency validation implementation used a BigInt literal incompatible with the configured TypeScript compilation target.

Explain:

- Why the compiler rejected the implementation.
- Why BigInt was initially considered.
- How bounded safe-integer comparisons resolved the problem.
- How exact integer-cent monetary calculations were preserved.

### 4.5 Incorrect CSV test expectations

An initial CSV validation test expected 11 rejected records, whereas inspection established that 14 records should be rejected.

Explain:

- How the incorrect expected result was established.
- The actual duplicate and invalid-record behaviour.
- How the correct expected result was independently determined.
- Why test expectations must not simply be changed to match application output.
- The importance of independently verified test data and expected results.

### 4.6 Concurrent typecheck and production build

A TypeScript check encountered missing generated Next.js type files while the production build was running concurrently.

Explain:

- The interaction between generated files and concurrent verification commands.
- Why the failure was transient.
- How sequential execution resolved the issue.
- How verification commands should be organised to avoid similar interference.

### 4.7 Auth.js UntrustedHost error

A local production-mode HTTP verification attempt encountered an Auth.js `UntrustedHost` error.

Explain:

- The purpose of trusted-host validation.
- Why the local verification environment encountered the error.
- How configuring the appropriate local `AUTH_URL` resolved the issue.
- Why disabling security controls indiscriminately would be an inappropriate solution.

### 4.8 Windows console encoding and euro symbols

An HTTP verification script required its euro-symbol regular expression to be adjusted for the Windows console encoding.

Explain:

- How encoding differences affected the verification.
- Why this was a verification problem rather than necessarily an application pricing defect.
- How the verification script was corrected.

### 4.9 JSX syntax error

A misplaced JSX closing tag caused linting and production build failures during customer price-level management development.

Explain:

- The nature of the syntax error.
- How the verification tools detected it.
- How the JSX structure was corrected.
- The importance of incremental linting and compilation.

### 4.10 Incorrect HTTP assertion against React-generated HTML

An HTTP verification assertion incorrectly expected discount text to appear as a contiguous string in raw HTML.

React-generated markup separated parts of the visible text.

Explain:

- The distinction between raw HTML and rendered page text.
- Why the assertion failed despite correct visible application behaviour.
- How checking rendered text resolved the problem.
- Why tests should verify meaningful behaviour rather than unnecessarily relying on presentation implementation details.

### 4.11 Integration database safety guard

Phase 6 Stage A identified a confirmed defect in the integration-test database guard.

The original implementation compared connection URL components without adequately normalising equivalent database destinations.

For example, `localhost` and `127.0.0.1`, or implicit and explicit PostgreSQL port 5432, could identify the same database while passing the separation check.

Explain:

- The original safety assumption.
- Why different connection strings do not necessarily identify different databases.
- How the defect was discovered through synthetic, nonconnecting URL tests.
- The potential consequences of running destructive integration fixtures against application data.
- The proposed or implemented fail-closed validation.
- Host and port normalisation.
- Separate database credentials and database instances.
- Actual database identity verification.
- The importance of layered safety controls.

Explicitly state that no application data loss was observed.

Check the current Stage B implementation before describing any corrective action as complete.

### 4.12 Mocked tests and false confidence

The project reached 175 passing unit tests without a persistent real PostgreSQL integration test suite.

Some tests simulated transaction rollback and database update behaviour.

Explain:

- Why passing unit tests did not establish actual PostgreSQL behaviour.
- The difference between testing a mock and testing a real database transaction.
- Why mocked rollback tests cannot establish PostgreSQL atomicity.
- The importance of database-backed integration tests.
- How meaningful test coverage differs from test quantity.

Classify this as a verification gap rather than claiming that mocking itself is inherently incorrect.

### 4.13 Optimistic concurrency and the ABA problem

The initial customer price-level update mechanism compared the expected previous price level with the current database value.

This did not detect intervening changes that returned the record to its original price level.

Explain:

- The original optimistic concurrency mechanism.
- How a Bronze → Gold → Bronze sequence demonstrates the ABA problem.
- Why comparing only the current value is insufficient.
- How record versioning can detect intervening changes.
- How an atomic conditional database update prevents stale writes.

Verify whether version-based concurrency has been implemented before documenting it as a completed correction.

### 4.14 Unsafe development seed assumptions

The original development seed could overwrite existing demonstration account passwords, roles, customer price levels and product information.

Its primary safety restriction was checking `NODE_ENV`.

Explain:

- Why NODE_ENV alone is insufficient to identify a safe database destination.
- The risks of repeatable but destructive seed behaviour.
- Explicit development-only opt-in.
- Database destination validation.
- Non-destructive insert-if-missing behaviour.
- Separation between normal seeding and deliberate data reset operations.

Do not claim that existing application data was damaged unless supported by evidence.

### 4.15 Missing audit trail

Earlier discussions considered a customer price-level audit trail, but Stage A established that it was not implemented.

Explain:

- The difference between a modification timestamp and a historical audit record.
- Why the `updated_at` column does not constitute a complete audit trail.
- How schema, migration and service inspection established the actual implementation status.
- The importance of verifying that requested enhancements were implemented.
- How transactional audit insertion can preserve consistency between customer updates and audit records.

Clearly identify this as an optional enhancement and implementation-verification issue, rather than a failure to meet the original mandatory assessment requirements.

### 4.16 Authentication hardening limitations

Investigate the Stage A finding that unknown accounts return immediately while known accounts perform bcrypt password verification.

Explain:

- The potential account-enumeration timing side channel.
- Why generic error messages alone may not eliminate information disclosure.
- How a dummy bcrypt comparison can reduce the obvious timing difference.
- The absence of login rate limiting.
- Remaining production authentication limitations.

Distinguish source-level risks from demonstrated vulnerabilities.

Do not claim that a timing attack was successfully performed or that the proposed correction eliminates every timing side channel.

### 4.17 Database unavailability

Investigate the reported failure of the public root layout when a signed-in user's identity could not be verified because PostgreSQL was unavailable.

Explain:

- The dependency between the root layout, session identity and database lookup.
- Why database unavailability caused an application error.
- The distinction between authentication failure and infrastructure failure.
- How graceful error handling can improve availability without weakening access controls.
- Why protected operations must fail closed.

### 4.18 Additional findings

Identify any further genuine mistakes or incorrect assumptions discovered during Stage B or subsequent development.

Do not restrict the document to the examples listed above.

## 5. Overall lessons learned

Conclude the document with a synthesis of the most important lessons from the project.

Discuss:

### AI-generated code requires independent verification

Explain why plausible, syntactically correct code may still contain incorrect assumptions or subtle defects.

### Passing tests do not guarantee correctness

Discuss incorrect test expectations, mocked behaviour, missing integration coverage and untested security boundaries.

### Security and data integrity require layered controls

Discuss server-side authorisation, database constraints, transaction boundaries, environment validation and fail-closed behaviour.

### Requirements must be traced to implementation

Explain why an instruction or AI-generated completion summary does not establish that a feature actually exists.

### Small incremental changes improve reliability

Discuss frequent linting, compilation, testing, code review and controlled database migrations.

### Developer accountability remains essential

Explain that the developer remains responsible for understanding, reviewing, verifying and maintaining AI-generated software.

## 6. Documentation standards

Use clear, professional technical English.

Use British English spelling where appropriate.

Write for an audience of software developers and technical interviewers.

Use:

- Markdown headings.
- Summary tables.
- Syntax-highlighted code blocks.
- Relevant relative links to repository files.
- Concise but technically meaningful explanations.

Where useful, show short before-and-after code examples.

Avoid unnecessary repetition and excessive code listings.

Do not present every compiler error as a serious engineering failure.

Distinguish between:

- AI-generated implementation mistakes.
- Developer mistakes.
- Environmental and configuration problems.
- Incorrect test assumptions.
- Confirmed defects.
- Potential security risks.
- Missing verification.
- Intentional design trade-offs.
- Optional features not yet implemented.

Do not assign responsibility to the developer or AI assistant unless supported by available evidence.

## 7. Maintainability

Treat `docs/mistakes.md` as a living document.

Preserve previously documented findings when updating it.

When an outstanding issue is corrected:

- Update its status.
- Record the actual corrective action.
- Add verification evidence.
- Preserve the original problem description.

Add new findings using the next available identifier.

Do not silently remove earlier mistakes after they have been corrected.

## 8. Development constraints

This is a documentation task only.

Do not:

- Modify application source code.
- Modify database schema or migrations.
- Modify existing tests.
- Change dependencies.
- Execute database mutations.
- Reset or reseed databases.
- Expose credentials or secrets.
- Invent historical implementation details.
- Invent test results.
- Create Git commits.
- Push repository changes.

Create `docs/mistakes.md` and report:

1. Number of findings documented.
2. Number resolved.
3. Number partially resolved.
4. Number awaiting correction.
5. Number classified as documented limitations.
6. Any findings for which historical evidence was insufficient.
7. The three strongest examples for discussion during the technical interview.

Stop after completing the documentation task.