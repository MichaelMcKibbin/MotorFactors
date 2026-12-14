# Ballykeel Trade Portal — Phase 3: CSV Import, Validation and Error Reporting

## 1. Project context

You are acting as an AI software development assistant, helping me implement a practical software engineering assessment for a Junior Developer position at Irish B2B software and systems company.

The application is a trade customer portal for a fictional Irish automotive parts supplier, Ballykeel Motor Factors.

The following development phases have been completed:

- Phase 1: Project framework, database schema, seed data and testing infrastructure.
- Phase 2: Authentication, session management, role-based authorisation and customer account isolation.

The application currently uses:

- Node.js 22.
- Next.js with App Router.
- React.
- TypeScript with strict mode.
- Tailwind CSS.
- PostgreSQL 16.
- Drizzle ORM.
- Zod.
- Vitest.
- pnpm.
- Docker Compose.

A project-specific Node.js 22 runtime has been configured through `pnpm-workspace.yaml`. Preserve this configuration.

All Phase 2 manual verification checklist items have been completed successfully.

The complete assessment has a maximum development time of four hours. Keep this phase focused, secure, maintainable and proportionate to the application.

I am the responsible developer and must be able to understand, review and explain all generated code.

## 2. Objective

Implement the staff-only CSV product import functionality.

The completed feature must allow an authorised staff user to:

1. Select and upload a CSV file.
2. Validate its structure and contents.
3. Preview the proposed changes.
4. Review invalid records, duplicate records and warnings.
5. Confirm or cancel the import.
6. Insert new products and update existing products.
7. Receive a clear import results summary.

The database must not be modified during the preview stage.

Do not implement customer product search, discounted product pricing or staff customer price-level management during this phase.

## 3. Review the existing implementation

Before making changes, inspect:

- `package.json`.
- `pnpm-workspace.yaml`.
- Existing Next.js configuration.
- Existing database schema.
- Drizzle ORM database connection.
- Database seed script.
- Existing staff authentication and authorisation helpers.
- Existing staff upload page.
- Existing application layout and UI components.
- Existing sample CSV file.
- Vitest configuration and existing tests.
- README and development log.

Identify reusable functionality and any missing dependencies.

Use the actual existing database table names, column names, types and project conventions.

Do not assume that the project structure exactly matches the original scaffolding specification.

Provide a brief implementation plan before proceeding.

## 4. Dependencies

Use Papa Parse for CSV parsing and Zod for input validation.

If Papa Parse is not already installed, install it using pnpm.

Install TypeScript type definitions if required.

Reuse existing dependencies wherever possible.

Do not introduce a separate backend framework, background processing system, message queue or additional database service.

Do not modify the existing Node.js runtime configuration.

## 5. CSV file format

The expected CSV format contains the following required columns:

- `part_number`
- `description`
- `list_price`
- `stock`

The original assessment sample is:

```csv
part_number,description,list_price,stock
BRK-1042,Front brake pads Ford Focus 2015-2018,48.50,22
FLT-0310,Oil filter VW 1.6 TDI,9.95,140
BAT-0075,075 car battery 12V 60Ah,112.00,6
WPR-2400,Wiper blade 24 inch,14.20,0
CLT-5531,Clutch kit Toyota Corolla 2009-2013,265.00,3
EXH-7710,Exhaust clamp 50mm,,15
BRK-1042,Front brake pads Ford Focus 2015-2018,52.00,22
```

The missing price and duplicate part number are intentional assessment scenarios.

Preserve the original sample file without correcting or removing these records.

The CSV parser must support:

- A header row.
- Standard comma-separated values.
- Quoted fields.
- Commas within quoted descriptions.
- Escaped double quotes.
- Windows CRLF line endings.
- Unix LF line endings.
- UTF-8 encoded files.
- UTF-8 byte order marks.
- Blank lines.
- Required columns appearing in a different order.

Do not implement CSV parsing manually using string splitting.

Use the CSV parsing library's established functionality.

## 6. Staff authorisation

CSV import functionality must be restricted to authenticated STAFF users.

Reuse the existing server-side authentication and authorisation helpers.

Perform independent server-side authorisation checks for:

- Accessing the upload page.
- Submitting a file for validation and preview.
- Confirming an import.
- Any database mutation associated with an import.

Do not rely solely on protected layouts, hidden navigation links or disabled buttons.

An authenticated CUSTOMER must not be able to invoke the CSV preview or import operations directly.

Unauthenticated requests must also be rejected.

Never trust a role, user ID or authorisation flag supplied by the browser.

## 7. File upload validation

Implement file-level validation before processing individual records.

Use the following initial limits:

- Maximum file size: 5 MiB.
- Maximum number of data records: 10,000.
- Expected file extension: `.csv`.
- Expected delimiter: comma.
- Expected encoding: UTF-8.

These are application design limits rather than explicit assessment requirements.

Validate the actual file contents on the server.

Do not rely solely on the filename, browser file picker or MIME type.

Recognise that browsers may provide different MIME types for valid CSV files.

Reject:

- Missing files.
- Empty files.
- Oversized files.
- Files exceeding the maximum record count.
- Files containing binary or clearly invalid content.
- Files with invalid or missing required headers.
- Files containing duplicate required header names.
- Files with no usable data records.
- Files with unrecoverable CSV parsing errors.

Normalise header names by removing a UTF-8 byte order mark where applicable, trimming surrounding whitespace and converting them to lowercase.

Allow required columns to appear in any order.

Additional columns may be ignored, but report a warning identifying them.

Reject files containing ambiguous duplicate headers after normalisation.

Configure any Next.js request body size limits necessary for the chosen upload mechanism.

Ensure that the application-level file size limit is enforced independently of framework-level limits.

## 8. CSV parsing

Parse the CSV on the server using Papa Parse.

Configure parsing to:

- Recognise the header row.
- Ignore genuinely empty lines.
- Preserve values as strings until explicit validation.
- Avoid automatic numeric conversion.
- Report parsing errors.
- Preserve record order.
- Associate validation errors with the relevant CSV record.

Do not use automatic dynamic typing for part numbers, prices or stock quantities.

Part numbers may contain leading zeroes or characters that must be preserved.

Distinguish between:

- Fatal file-level errors.
- Recoverable individual record errors.
- Non-fatal warnings.

Reject the entire file when a parsing error makes record boundaries or the overall file structure unreliable.

Where malformed records can be identified reliably, report and exclude those records.

For error reporting, use a CSV record number or accurately determined physical line number.

Do not claim to report physical line numbers if quoted multiline fields make that numbering inaccurate.

Clearly label the numbering convention used.

## 9. Individual record validation

Use Zod and small, independently testable validation functions.

### Part number

- Required.
- Must not be empty or whitespace-only.
- Trim surrounding whitespace.
- Preserve leading zeroes.
- Use a consistent case-normalisation policy.
- Prefer uppercase part numbers for consistent matching.
- Enforce a sensible maximum length compatible with the database schema.
- Do not impose unnecessary restrictions on legitimate automotive part-number formats.

### Description

- Required.
- Must not be empty or whitespace-only.
- Trim surrounding whitespace.
- Enforce a sensible maximum length compatible with the database schema.
- Preserve meaningful punctuation and characters.
- Treat descriptions as plain text, not HTML.

### List price

- Required.
- Must be a valid non-negative decimal amount.
- Accept values such as `48`, `48.5` and `48.50`.
- Reject negative values.
- Reject non-numeric values.
- Reject values with more than two decimal places.
- Reject scientific notation.
- Reject currency symbols.
- Reject ambiguous thousands separators.
- Reject values exceeding the database column's supported range.
- Accept zero, but generate a warning.

Convert validated decimal strings to integer cents without introducing floating-point rounding errors.

Prefer exact string-based decimal conversion.

For example:

- `48.50` becomes `4850`.
- `9.95` becomes `995`.
- `112.00` becomes `11200`.
- `14.2` becomes `1420`.
- `0` becomes `0`.

Do not use `parseFloat()` alone as validation.

Do not silently convert invalid or missing prices to zero.

### Stock

- Required.
- Must be a non-negative integer.
- Accept zero.
- Reject negative values.
- Reject fractional values.
- Reject scientific notation.
- Reject non-numeric values.
- Reject values exceeding the database column's supported range.

Do not silently convert invalid or missing stock quantities to zero.

### Validation output

Return structured validation results containing:

- CSV record number.
- Part number, if available.
- Validated and normalised product data, where applicable.
- Validation errors.
- Non-fatal warnings.

Provide meaningful, user-friendly error messages.

For example:

- "List price is required."
- "List price must be a non-negative amount with no more than two decimal places."
- "Stock must be a non-negative whole number."
- "Part number is required."

Where practical, report all validation errors for a record rather than only the first error.

## 10. Duplicate part-number handling

Detect duplicate part numbers within the uploaded CSV file.

Perform duplicate detection after applying the chosen part-number normalisation policy.

For example, the following values should be treated as the same part number if uppercase normalisation is used:

- `BRK-1042`
- `brk-1042`
- ` BRK-1042 `

If a part number appears more than once in the uploaded file:

- Flag all occurrences as conflicting duplicate records.
- Exclude all occurrences from the import.
- Report the relevant CSV record numbers.
- Do not silently select the first or last occurrence.
- Do not overwrite an existing database record using an ambiguous duplicate.

Apply duplicate detection even if one of the occurrences has another validation error.

This is a deliberate conservative business rule intended to prevent accidental price or stock changes.

An existing part number in the database is not a CSV duplicate error.

Existing database records should be considered for update.

## 11. Import preview

Implement a two-stage import process:

1. Validate and preview.
2. Confirm and apply.

The preview operation must not insert, update or delete any database records.

After parsing and validating the file, compare valid, non-conflicting CSV records against the existing product catalogue.

Classify records as:

- NEW: Part number does not currently exist in the database.
- UPDATED: Part number exists and one or more imported values differ.
- UNCHANGED: Part number exists and all imported values match.
- REJECTED: Record contains validation errors or conflicting duplicates.

Warnings are an additional property of a record rather than a mutually exclusive classification.

Use efficient database queries to retrieve existing products.

Avoid executing an individual database query for every CSV record during preview.

Retrieve only the fields needed for comparison.

The preview summary should contain:

- Filename.
- Total number of data records.
- Number of new records.
- Number of records to update.
- Number of unchanged records.
- Number of rejected records.
- Number of records with warnings.
- Fatal file-level errors, if any.

Ensure the mutually exclusive record counts reconcile with the total number of data records.

For updated records, show which values will change.

Where practical, display previous and proposed values for:

- Description.
- List price.
- Stock quantity.

Display monetary values in euros with two decimal places.

All prices are exclusive of VAT.

For rejected records, show:

- CSV record number.
- Part number, if available.
- Error descriptions.

The preview must clearly explain that rejected records will not be imported.

Do not allow confirmation if there are fatal file-level errors or no new or updated valid records.

## 12. Preview and confirmation security

The browser must not be trusted to supply validated product records, calculated prices, record classifications or authorisation information.

Do not implement an import endpoint that blindly accepts a client-generated array of supposedly validated records.

Use a simple, secure confirmation mechanism appropriate to the assessment.

A preferred approach is:

- Retain the original selected CSV file in the client component.
- Submit the original file to the server for preview.
- On confirmation, submit the original file again.
- Repeat staff authorisation, parsing, file validation, row validation and duplicate detection on the server.
- Recalculate the proposed database changes before applying them.

Associate the preview with a server-generated integrity-protected token containing the file hash, authenticated staff identity, preview state and expiry, or use an equivalent secure server-side mechanism.

Reject confirmation if the file or authenticated staff identity does not match the preview.

Use a short preview expiry period, such as 15 minutes.

If the relevant database records have changed since preview, reject the stale confirmation and require a new preview.

Perform the final database state verification within the import transaction, using an appropriate concurrency control mechanism.

Do not silently apply materially different changes from those the staff user reviewed.

Use established Node.js cryptographic functionality or existing application security mechanisms where required.

Do not invent custom cryptographic algorithms.

Do not expose authentication secrets or signing keys to the browser.

Avoid storing uploaded files permanently.

Avoid adding a new database table solely to support preview functionality unless genuinely necessary.

If the proposed mechanism is incompatible with the existing architecture, explain the issue and implement the simplest secure alternative that preserves the preview and confirmation requirements.

## 13. Database import operations

Use the existing Drizzle ORM database connection and parts table.

Use the normalised part number as the unique product identifier.

For valid confirmed records:

### New products

Insert the product with:

- Part number.
- Description.
- List price in integer cents.
- Stock quantity.
- Appropriate creation and update timestamps.

### Existing products

Update the existing record when any of the following values differ:

- Description.
- List price.
- Stock quantity.

Preserve:

- Existing primary key.
- Existing creation timestamp.
- Any unrelated fields.

Update the modification timestamp when a record actually changes.

### Unchanged products

Do not perform unnecessary updates.

Do not modify their timestamps.

### Missing products

If an existing database product does not appear in the uploaded CSV, leave it unchanged.

The CSV import is an insert-and-update operation, not a complete catalogue replacement.

Never delete products as part of this import.

Use Drizzle ORM's supported conflict-handling and upsert functionality where appropriate.

Ensure database uniqueness and non-negative value constraints remain effective.

Use parameterised queries.

Do not construct SQL by concatenating CSV values.

## 14. Transaction management

Apply all confirmed valid changes within a PostgreSQL database transaction.

The transaction must ensure that:

- All accepted inserts and updates succeed together.
- A database failure rolls back the entire set of accepted changes.
- Rejected CSV records are not included in database mutations.
- No partially applied import is left behind after a database failure.

Distinguish between:

- Partial acceptance at the validation stage, where invalid CSV records are excluded.
- Atomic execution at the database stage, where all accepted changes succeed or fail together.

Use efficient bulk operations or reasonable batches where practical.

All batches must remain within the same transaction.

Do not silently swallow database exceptions.

Return a safe, user-friendly error message if the transaction fails.

Do not expose raw SQL, database credentials, stack traces or internal connection details to the browser.

Do not report a successful import until the transaction has committed.

## 15. Staff upload page

Complete the existing `/staff/upload` page.

Preserve the application's current visual design, branding, responsive layout and accessibility conventions.

The page should contain the following sections.

### Introduction

Page heading: "Import Product Catalogue"

Suggested description:

"Upload a CSV file to add new products or update existing product descriptions, prices and stock quantities. You will be able to review the proposed changes before applying them."

### File requirements

Display:

- Accepted file format.
- Required column names.
- Maximum file size.
- Maximum number of records.
- Prices must be in euros, excluding VAT.
- Existing products absent from the file will not be deleted.

### File selection

Provide:

- Accessible file input.
- Selected filename.
- File size.
- Validate and Preview button.
- Loading or processing state.
- Clear validation feedback.

A standard file input is sufficient.

Drag-and-drop support is optional and should not delay the core implementation.

### Preview summary

Display summary cards or an equivalent compact layout for:

- Total records.
- New products.
- Products to update.
- Unchanged products.
- Rejected records.

Display warnings separately.

Use clear labels and appropriate visual indicators.

Do not rely solely on colour to communicate record status.

### Preview details

Provide a readable table containing relevant fields, such as:

- CSV record number.
- Part number.
- Description.
- List price.
- Stock.
- Import status.
- Validation errors or warnings.

For updated records, show the existing and proposed values where practical.

Keep the interface responsive.

For large files, limit the number of records rendered at once using simple pagination or a clearly identified display limit.

Do not silently hide the existence of additional errors.

### Confirmation

Provide:

- Confirm Import button.
- Cancel button.
- Clear explanation of how many products will be inserted or updated.
- Clear explanation that rejected records will be excluded.
- Clear explanation that existing products will not be deleted.

Require explicit confirmation before applying changes.

If rejected records exist, make it clear that confirming will import only the valid, non-conflicting records.

Disable confirmation when there are no applicable changes or fatal validation errors exist.

Prevent accidental repeated submissions while an import is processing.

### Cancellation

Cancelling the preview must:

- Discard the pending import from the interface.
- Clear or reset the selected file as appropriate.
- Leave the database unchanged.

### Import results

Following successful confirmation, display:

- Number of products inserted.
- Number of products updated.
- Number of unchanged products skipped.
- Number of rejected records.
- Warnings.
- Completion status.

Use wording such as:

"Import completed successfully. 4 products were added, 2 products were updated, 3 products were unchanged and 2 records were rejected."

Only report actual committed database results.

Do not use estimated preview counts as proof of successful database changes.

Provide an option to begin another import.

## 16. Error reporting

Provide clear and actionable error messages for staff.

Distinguish between:

- File-level errors.
- Individual record errors.
- Duplicate part-number conflicts.
- Non-fatal warnings.
- Stale or expired previews.
- Database import failures.

Example messages:

- "The uploaded file is missing the required column: list_price."
- "Record 6: List price is required."
- "Records 1 and 7: Duplicate part number BRK-1042. Both records have been excluded."
- "Record 4: Stock must be a non-negative whole number."
- "Record 8: List price is zero. Please verify that this is intentional."
- "The product catalogue has changed since this preview was generated. Please preview the file again."
- "The import could not be completed. No product changes have been saved."

Ensure errors are displayed as escaped text.

Do not render CSV values using unsafe HTML injection.

Do not expose sensitive application or database information.

A downloadable error report is optional. Prioritise clear on-screen reporting.

If implementing CSV error-report downloads, protect against spreadsheet formula injection.

## 17. Sample data and demonstration files

Preserve the original `sample-data/parts.csv` assessment file.

Create additional CSV files for development, manual verification and interview demonstration.

### `sample-data/parts-valid.csv`

Include a clean set of valid records with:

- Existing products.
- New products.
- Products with zero stock.
- Descriptions containing quoted commas.

### `sample-data/parts-update.csv`

Include records demonstrating:

- An existing product with an updated price.
- An existing product with an updated stock quantity.
- An existing product with an updated description.
- An unchanged existing product.
- At least two new products.
- Existing products deliberately omitted from the CSV.

### `sample-data/parts-invalid.csv`

Include records demonstrating:

- Missing part number.
- Missing description.
- Missing list price.
- Negative list price.
- Invalid decimal precision.
- Non-numeric list price.
- Missing stock.
- Negative stock.
- Fractional stock.
- Duplicate part numbers.
- Duplicate part numbers with different case or surrounding whitespace.
- Zero price generating a warning.

### `sample-data/parts-invalid-headers.csv`

Include an invalid header structure, such as a missing required column.

Ensure all sample files contain fictional product information.

Document the purpose and expected behaviour of each sample file.

Do not automatically import these files during application startup.

Do not change the existing database seed behaviour unnecessarily.

## 18. Suggested code organisation

Keep the implementation modular without introducing excessive abstraction.

Use the existing project structure and conventions.

Where appropriate, separate:

- CSV parsing.
- File validation.
- Record validation.
- Currency conversion.
- Duplicate detection.
- Import classification.
- Preview generation.
- Preview confirmation.
- Database import operations.
- Server actions or route handlers.
- Presentation components.

Possible locations include:

```text
src/
├── app/
│   └── staff/
│       └── upload/
│           ├── page.tsx
│           ├── actions.ts
│           └── components/
├── lib/
│   ├── csv/
│   │   ├── parser.ts
│   │   ├── validation.ts
│   │   ├── duplicates.ts
│   │   └── types.ts
│   └── pricing/
│       └── currency.ts
└── services/
    └── product-import.ts

tests/
├── unit/
│   ├── csv-parser.test.ts
│   ├── csv-validation.test.ts
│   ├── currency.test.ts
│   └── product-import.test.ts
└── integration/
    └── product-import.test.ts
```

This structure is illustrative rather than mandatory.

Combine closely related functionality where that improves readability.

Do not create unnecessary empty modules or generic repository frameworks.

Keep database access, preview integrity mechanisms and authorisation in server-only modules.

## 19. Automated tests

Extend the existing Vitest infrastructure.

Prioritise meaningful tests that exercise actual business behaviour.

### CSV parsing tests

Test:

- Valid CSV file.
- Quoted descriptions containing commas.
- Escaped double quotes.
- Quoted multiline fields.
- UTF-8 byte order mark.
- Windows CRLF line endings.
- Unix LF line endings.
- Blank lines.
- Reordered headers.
- Additional columns.
- Missing required headers.
- Duplicate normalised headers.
- Empty file.
- Invalid CSV structure.
- Oversized file.
- Maximum record-count enforcement.

### Currency conversion tests

Test:

- `48.50` converts to `4850`.
- `9.95` converts to `995`.
- `112.00` converts to `11200`.
- `14.2` converts to `1420`.
- `0.29` converts to `29`.
- `19.99` converts to `1999`.
- `0` converts to `0`.
- Missing price is rejected.
- Negative price is rejected.
- Non-numeric price is rejected.
- More than two decimal places is rejected.
- Scientific notation is rejected.
- Out-of-range values are rejected.

### Record validation tests

Test:

- Valid product record.
- Missing part number.
- Missing description.
- Missing price.
- Missing stock.
- Negative stock.
- Fractional stock.
- Non-numeric stock.
- Zero stock.
- Zero price warning.
- Whitespace normalisation.
- Part numbers containing leading zeroes.
- Database-compatible field-length limits.

### Duplicate detection tests

Test:

- Exact duplicate part numbers.
- Case-insensitive duplicate detection under the selected normalisation policy.
- Duplicates containing surrounding whitespace.
- All occurrences of a conflicting duplicate are excluded.
- Duplicate detection when one occurrence contains other validation errors.
- Existing database part numbers are not incorrectly classified as CSV duplicates.

### Import classification tests

Test:

- New product classified as NEW.
- Changed price classified as UPDATED.
- Changed stock classified as UPDATED.
- Changed description classified as UPDATED.
- Identical product classified as UNCHANGED.
- Invalid record classified as REJECTED.
- Duplicate records classified as REJECTED.
- Summary counts reconcile with total records.
- Warning counts are independent of record classification.

### Authorisation and confirmation tests

Test:

- Unauthenticated user cannot preview a CSV.
- Unauthenticated user cannot confirm an import.
- CUSTOMER cannot preview a CSV.
- CUSTOMER cannot confirm an import.
- STAFF can preview a CSV.
- STAFF can confirm a valid import.
- Preview does not modify the database.
- Tampered preview data cannot bypass validation.
- A different CSV cannot be substituted after preview.
- An expired preview is rejected.
- A preview belonging to another staff identity is rejected.
- A stale database preview is rejected.
- Fatal validation errors prevent confirmation.

### Database integration tests

Where practical, use a dedicated PostgreSQL test database to verify:

- New products are inserted.
- Existing products are updated.
- Existing primary keys are preserved.
- Unchanged products are not modified.
- Existing products absent from the CSV are preserved.
- Invalid records are excluded.
- Duplicate records are excluded.
- Importing the same valid CSV again does not create duplicates.
- A database failure rolls back all accepted changes.
- Actual committed results match the import summary.

Never run destructive integration tests against the development or production database.

Use explicit test database configuration and safeguards.

If database integration testing cannot be completed within the assessment time, prioritise the most important unit tests and document the outstanding integration scenarios.

Do not claim that mocked database tests prove PostgreSQL transaction behaviour.

Do not mock away the actual logic being tested.

Do not generate tests that merely reproduce the implementation or always pass regardless of behaviour.

## 20. Security and data integrity requirements

Apply the following principles throughout:

- Server-side staff authorisation.
- Server-side file and record validation.
- Explicit import confirmation.
- No trust in client-generated validation results.
- File size and record-count limits.
- Exact monetary conversion.
- Database constraints.
- Parameterised queries.
- Transactional database mutations.
- No product deletion during imports.
- No partial database changes following a failed transaction.
- No silent overwriting of conflicting duplicate records.
- Safe handling of uploaded text.
- No exposure of sensitive database information.
- No permanent storage of uploaded files unless genuinely required.
- No unnecessary logging of complete uploaded file contents.

Document limitations honestly.

Do not claim that preview and confirmation can detect every possible business mistake.

A structurally valid but incorrect spreadsheet may still contain incorrect prices or stock quantities.

The preview reduces this risk but does not eliminate it.

Potential future enhancements may include:

- Price-change threshold warnings.
- Import history.
- Staff audit trails.
- Previous catalogue snapshots.
- Rollback of completed imports.
- Approval by a second staff member.
- More advanced spreadsheet support.

Do not implement these additional features during this phase.

## 21. Documentation

Update `README.md` to include:

- CSV import functionality.
- Required CSV format.
- File size and record-count limits.
- Validation rules.
- Duplicate-handling policy.
- Insert-and-update behaviour.
- Preview and confirmation workflow.
- Transaction management.
- Error reporting.
- Sample CSV files and their purposes.
- Automated test instructions.
- Known limitations.
- Current implementation status.

Update `docs/development-log.md` with the Phase 3 implementation.

Record:

- Significant implementation decisions.
- Dependencies added.
- Files created or modified.
- Actual problems encountered.
- Actual corrective actions.
- Tests executed and actual results.
- Outstanding issues.
- Security and data integrity limitations.

Do not invent AI mistakes, developer review activities or test results.

## 22. Development constraints

- Preserve the existing working application.
- Preserve authentication and authorisation functionality.
- Preserve the existing Node.js 22 configuration.
- Preserve the existing database credentials.
- Do not recreate the database.
- Do not delete the PostgreSQL persistent volume.
- Do not modify the existing seed data unnecessarily.
- Avoid unnecessary database schema changes.
- Use TypeScript strict mode.
- Avoid the `any` type.
- Keep the implementation simple and readable.
- Avoid unnecessary dependencies.
- Do not suppress compiler, linting or testing errors.
- Do not implement features belonging to later development phases.
- Do not create Git commits or push changes automatically.

If a schema change is genuinely necessary, explain the reason and use a non-destructive Drizzle migration.

## 23. Verification

After implementing the CSV import functionality, run the following commands where the environment permits:

```bash
pnpm lint
pnpm typecheck
pnpm test
pnpm build
```

Verify that the existing authentication and authorisation tests continue to pass.

Verify that the original assessment CSV and additional demonstration files produce the expected validation results.

Do not perform destructive tests against the development database.

Do not claim successful verification of functionality that has not been exercised.

## 24. Completion summary

At the end of this phase, provide a concise summary containing:

1. Files created or modified.
2. Dependencies added and their purpose.
3. CSV parsing and validation approach.
4. Currency conversion approach.
5. Duplicate-handling policy.
6. Import preview implementation.
7. Confirmation security mechanism.
8. Database insert and update implementation.
9. Transaction and rollback behaviour.
10. Staff authorisation enforcement.
11. Sample files created.
12. Actual lint, type-check, build and test results.
13. Manual verification instructions.
14. Known limitations and outstanding issues.

Stop after completing Phase 3.

Do not proceed to customer product search, discounted pricing or staff customer price-level management until explicitly instructed.