# Ballykeel Trade Portal — Phase 5: Staff Customer Price-Level Management

## 1. Project context

You are acting as an AI software development assistant, helping me implement a practical software engineering assessment for a Junior Developer position at Irish B2B software and systems company.

The application is a trade customer portal for a fictional Irish automotive parts supplier, Ballykeel Motor Factors.

The following development phases have been implemented:

- Phase 1: Project framework, database schema, seed data and testing infrastructure.
- Phase 2: Authentication, session management, role-based authorisation and customer account isolation.
- Phase 3: Staff CSV import, file and record validation, duplicate detection, secure import preview and confirmation, transactional database updates and error reporting.
- Phase 4: Customer product search, server-side discounted pricing, stock availability, search validation, pagination and customer data isolation.

Previous functionality has undergone manual verification and automated testing, including SQL injection-like input testing of the product search functionality.

The application currently uses:

- Node.js 22.
- Next.js with App Router.
- React.
- TypeScript with strict mode.
- Tailwind CSS.
- PostgreSQL 16.
- Drizzle ORM.
- Zod.
- Papa Parse.
- Vitest.
- pnpm.
- Docker Compose.

A project-specific Node.js 22 runtime is configured through `pnpm-workspace.yaml`. Preserve this configuration.

The complete assessment has a maximum development time of four hours. Keep this phase focused, secure, maintainable and proportionate to the application.

I am the responsible developer and must be able to understand, review and explain all generated code.

## 2. Objective

Implement staff-only customer price-level management.

At the end of this phase, an authorised staff user must be able to:

1. Navigate to the customer management page.
2. View existing trade customer accounts.
3. Search for customers by business name.
4. Filter customers by their current price level.
5. View each customer's assigned price level and discount percentage.
6. Select a different price level for a customer.
7. Review and explicitly confirm the proposed change.
8. Save the change securely to PostgreSQL.
9. Receive clear confirmation of the successful update.

The affected customer must receive prices based on their new price level on their next product search or page refresh, without having to log out and log in again.

Where practical within the available time, record successful price-level changes in a lightweight database-backed audit trail.

Do not implement customer registration, account creation, customer deletion, password resets or general customer profile editing.

## 3. Review the existing implementation

Before making changes, inspect:

- `package.json`.
- `pnpm-workspace.yaml`.
- Existing Next.js configuration.
- Existing database schema.
- Drizzle ORM database connection.
- Existing customer and user tables.
- Existing database constraints and price-level definitions.
- Existing authentication and authorisation helpers.
- Existing customer account retrieval logic.
- Existing server-side pricing service.
- Existing customer product search implementation.
- Existing staff dashboard.
- Existing `/staff/customers` page.
- Existing application layout and UI components.
- Existing Vitest configuration and tests.
- README and development log.

Identify reusable functionality and any necessary schema changes.

Use the actual existing database table names, column names, types and project conventions.

Do not assume that the current project structure exactly matches the original scaffolding specification.

Reuse the existing price-level definitions and pricing rules.

Do not create a second independent implementation of the discount percentages.

Provide a brief implementation plan before proceeding.

## 4. Business requirements

Ballykeel Motor Factors has three fixed trade customer price levels.

| Price level | Discount from list price | Percentage payable |
|---|---:|---:|
| BRONZE | 10% | 90% |
| SILVER | 15% | 85% |
| GOLD | 20% | 80% |

All product prices are denominated in euros and exclude VAT.

Each trade customer account has exactly one assigned price level.

Only authorised staff users may change a customer's assigned price level.

Customers must not be able to change their own price level or the price level of another customer.

Staff may assign any of the three supported price levels to an existing customer.

Staff must not be able to:

- Create additional price levels.
- Enter arbitrary discount percentages.
- Change the discount percentage associated with an existing price level.
- Assign an unsupported price level.
- Modify unrelated customer account information through the price-level update operation.

The price-level assignment must remain stored in the existing customer database record.

Do not create separate customer-specific copies of product prices.

## 5. Staff authentication and authorisation

Customer management functionality must be restricted to authenticated STAFF users.

Reuse the existing server-side authentication and authorisation helpers.

Perform independent server-side authorisation checks for:

- Accessing the customer management page.
- Retrieving the customer list.
- Searching and filtering customers.
- Retrieving an individual customer for price-level editing.
- Submitting a price-level change.
- Performing the database mutation.
- Retrieving audit history, if implemented.

Do not rely solely on protected layouts, hidden navigation links or disabled buttons.

Reject:

- Unauthenticated requests.
- CUSTOMER users attempting to access staff functionality.
- Users with invalid or unrecognised roles.
- Users whose current database records no longer permit staff access.

Never trust a role, staff identity or authorisation flag supplied by the browser.

Determine the identity of the staff user exclusively from the authenticated session and verified database records.

A customer ID supplied by the staff interface identifies the target customer, but does not establish authorisation.

Validate both the authenticated staff identity and the requested target customer independently.

## 6. Customer listing

Complete the existing `/staff/customers` page.

Retrieve existing trade customer accounts from PostgreSQL using Drizzle ORM.

Display the following information where available:

- Business name.
- Current price level.
- Current discount percentage.
- Date the account was last modified.
- Action to change the price level.

An associated account email may be displayed if it is useful and can be retrieved safely using the existing schema.

Do not expose password hashes, authentication tokens, session information or unrelated user records.

Use explicit database field selection and safe response mapping.

Avoid retrieving complete user records when only customer account information is required.

Do not assume that each customer has exactly one associated user unless the existing schema enforces that relationship.

## 7. Customer search and filtering

Provide a simple server-side search facility.

Allow staff to search customers by full or partial business name.

Searches should be case-insensitive.

Use parameterised PostgreSQL queries through Drizzle ORM.

Reuse existing search validation and wildcard-escaping utilities where appropriate.

Treat search terms as literal text rather than executable SQL or unrestricted wildcard expressions.

Provide a price-level filter with the following options:

- All price levels.
- Bronze.
- Silver.
- Gold.

Allow business-name search and price-level filtering to operate together.

Validate all search and filter parameters on the server.

Use the following initial rules:

- Search term is optional.
- Trim surrounding whitespace.
- Maximum search length: 100 characters.
- Price-level filter must be a recognised price level or the supported All option.
- Page number must be a positive integer.
- Page size is fixed at 20 customers.

Unlike the customer product search page, an empty staff customer search should display the first page of customers.

Handle malformed or repeated query parameters safely.

Do not expose internal validation errors to the browser.

## 8. Sorting and pagination

Order customers alphabetically by business name.

Use a unique secondary ordering field where necessary to ensure deterministic results.

Apply ordering and pagination at the database level.

Use a fixed page size of 20 customers.

Where practical, display:

- Total matching customers.
- Current page.
- Total pages.
- Previous page.
- Next page.

Preserve search and filter parameters when navigating between pages.

Reset the page number to 1 when submitting a new search or changing the price-level filter.

Handle page numbers beyond the available result range gracefully.

Avoid unbounded queries and unsafe numeric offsets.

Reuse existing pagination components or utilities where appropriate.

Do not introduce a separate pagination framework.

## 9. Customer price-level editing

Provide a simple way for staff to change an individual customer's price level.

This may be implemented using:

- An inline editing form.
- A small accessible modal dialogue.
- A dedicated customer price-level editing page.

Choose the simplest approach compatible with the existing application architecture and UI conventions.

The editing interface must display:

- Customer business name.
- Current price level.
- Current discount percentage.
- Available price levels.
- Proposed new price level.
- Proposed discount percentage.

Use a dropdown or radio buttons containing only the three supported price levels.

Do not use a free-text price-level input.

Do not allow staff to enter arbitrary discount percentages.

The discount percentage must be derived from the existing authoritative pricing rules.

Provide Save or Review Change and Cancel controls.

Do not perform a database update merely because the staff user changes the dropdown selection.

Require an explicit confirmation before saving the change.

## 10. Change confirmation

Before applying a price-level change, display a clear confirmation showing the affected customer and the previous and proposed price levels.

For example:

"Change Oakwood Garage from Bronze (10% discount) to Gold (20% discount)?"

Also explain:

"This change will affect the customer's trade prices on their next product search or page refresh."

Provide:

- Confirm Change button.
- Cancel button.

Cancelling must leave the database unchanged.

If the proposed price level is identical to the existing price level:

- Do not perform an unnecessary database update.
- Do not modify the customer's update timestamp.
- Do not create a price-level change audit record.
- Display a suitable message indicating that no change is required.

Prevent accidental repeated submissions while a change is processing.

A confirmation dialogue is a usability safeguard, not an authorisation mechanism.

All security checks must still occur on the server.

## 11. Server-side input validation

Validate the price-level update request using Zod or the existing validation infrastructure.

The request should contain only the fields required for the operation, such as:

- Target customer ID.
- Proposed new price level.
- Expected current price level.
- Expected record version or modification timestamp, if used for concurrency protection.

Validate the customer ID according to the actual database schema.

For example, validate UUIDs if the schema uses UUID identifiers.

Validate the proposed price level against the existing authoritative enum or price-level definition.

Reject:

- Missing customer IDs.
- Malformed customer IDs.
- Non-existent customers.
- Missing price levels.
- Unsupported price levels.
- Arbitrary discount percentages.
- Invalid concurrency information.
- Malformed request payloads.

Prefer a strict input schema that rejects unexpected fields.

Do not accept arbitrary customer objects from the browser and spread them into a database update.

Do not allow mass assignment of customer fields.

The update operation must modify only the assigned price level and appropriate modification metadata.

## 12. Concurrent changes and stale-state protection

Two staff users may attempt to change the same customer's price level at approximately the same time.

Implement simple optimistic concurrency protection to avoid silently overwriting a change made by another staff member.

For example:

1. Staff user A opens a customer currently assigned Bronze.
2. Staff user B changes that customer to Silver.
3. Staff user A attempts to confirm an earlier Bronze-to-Gold change.
4. The application detects that the original state is no longer current.
5. Staff user A must review the updated account before confirming another change.

Use an approach compatible with the existing database schema.

Prefer an existing record version or modification timestamp if it provides reliable comparison semantics.

Alternatively, use an atomic conditional update based on the expected current price level and document its limitations.

Do not rely solely on a separate read followed by an unconditional update.

The final concurrency check must be enforced as part of the database mutation or an appropriately locked transaction.

If the expected customer state no longer matches:

- Reject the stale update.
- Leave the current price level unchanged.
- Return a safe, actionable error message.
- Refresh the displayed customer information.

Suggested message:

"This customer's price level has changed since you opened the account. Please review the current price level and try again."

Do not introduce a complicated distributed locking system.

## 13. Database update operation

Use the existing Drizzle ORM database connection and customer table.

The server-side update operation must:

1. Verify the authenticated staff user.
2. Validate the submitted input.
3. Locate the target customer.
4. Verify the expected current state.
5. Determine whether the requested change is necessary.
6. Update the customer's assigned price level.
7. Update the modification timestamp if a genuine change occurs.
8. Record the audit event if audit logging is implemented.
9. Return a safe result describing the committed change.

Preserve:

- Existing customer ID.
- Business name.
- Associated user accounts.
- Creation timestamp.
- All unrelated customer information.

Use parameterised database queries.

Ensure the existing database enum or check constraint continues to restrict the permitted price levels.

Check that the intended database record was actually updated.

Do not report a successful change if no matching customer record was updated.

Do not modify product records when changing a customer price level.

Do not calculate and persist new prices for every product.

The existing pricing service must calculate the appropriate trade price dynamically.

## 14. Lightweight price-level audit trail

If time permits, implement a small database-backed audit trail for successful customer price-level changes.

This is an additional design enhancement rather than a mandatory assessment requirement.

The purpose is to allow Ballykeel to establish:

- Which customer's price level changed.
- What the previous price level was.
- What the new price level is.
- Which authenticated staff user performed the change.
- When the change occurred.

First inspect whether the application already has a suitable audit mechanism.

Reuse existing audit infrastructure where appropriate.

If no suitable mechanism exists, consider a small table named `customer_price_level_history` or an equivalent name consistent with the existing schema.

Suggested fields:

- Unique audit record ID.
- Customer ID.
- Previous price level.
- New price level.
- Changed-by staff user ID.
- Changed-at timestamp.

Use appropriate foreign keys and database constraints.

Use the existing database identifier types.

Store timestamps consistently, preferably in UTC.

Derive the previous price level from the authoritative database state, not solely from a browser-supplied value.

Derive the changed-by user ID from the authenticated staff identity.

Do not accept the audit actor or audit timestamp from the browser.

The customer update and corresponding audit insert must occur within the same PostgreSQL transaction.

If either operation fails, roll back both.

Do not create successful-change audit records for:

- Cancelled changes.
- Rejected changes.
- Unauthorised requests.
- Failed transactions.
- No-op updates.

Do not expose audit records to trade customers.

If implementing audit history, keep records append-only through the application.

Do not provide audit editing or deletion functionality.

A simple staff-only recent history display is optional.

Do not build a generic application-wide auditing framework.

If the audit trail cannot be implemented and verified within the available time, document it as a future enhancement rather than delaying the mandatory price-level management functionality.

If introducing a new audit table, generate and apply a non-destructive Drizzle migration using the existing migration workflow.

Never reset the database or delete the PostgreSQL persistent volume.

## 15. Customer pricing integration

The existing Phase 4 pricing implementation must remain the authoritative source of customer trade prices.

Verify that the product search service retrieves the authenticated customer's current price level from PostgreSQL.

The current price level must not be taken exclusively from:

- A stale authentication session.
- A JWT claim containing an earlier price level.
- Browser state.
- Local storage.
- A hidden form field.
- A shared application cache.

After a successful staff price-level change, the affected customer's next product search or page refresh must use the new price level.

The customer must not need to:

- Log out.
- Log in again.
- Clear browser storage.
- Restart the application.
- Wait for a session to expire.

Verify that the customer's account page also displays the updated price level and discount on refresh.

An already displayed search result may remain visible until the customer performs another search or refreshes the page.

Real-time push notifications and automatic updates to already-open browser pages are not required.

Do not introduce WebSockets, server-sent events or polling solely for price-level updates.

## 16. Cache handling

Review the existing Next.js caching behaviour for:

- Staff customer listing.
- Staff customer editing.
- Customer account pages.
- Customer product search.
- Customer-specific pricing responses.

Use the appropriate dynamic rendering, cache invalidation or revalidation mechanisms for the installed Next.js version.

Ensure the staff interface reflects the committed price-level change.

Ensure subsequent customer searches use the current database state.

Do not place customer-specific pricing responses in a shared cache.

Do not rely solely on invalidating the staff customer management page to guarantee fresh customer pricing.

The authoritative customer price level must be retrieved when customer pricing is calculated.

Avoid unnecessary caching complexity.

## 17. Staff customer management page

Preserve the application's existing branding, responsive layout and accessibility conventions.

### Page heading

"Manage Trade Customers"

Suggested introductory text:

"View trade customer accounts and manage their assigned price levels. Changes apply to the customer's subsequent product searches."

### Search and filter controls

Provide:

- Business-name search field.
- Search button.
- Price-level filter.
- Clear filters option.

### Customer table

Display appropriate columns, such as:

- Business name.
- Current price level.
- Discount.
- Last modified.
- Actions.

Provide a clearly labelled Change Price Level or Edit action.

Use consistent presentation for Bronze, Silver and Gold.

Do not rely solely on colour to distinguish price levels.

### Empty state

If no customers match the search or filter, display:

"No customers match your search criteria."

Do not treat an empty result set as an application error.

### Loading and error states

Provide clear feedback while retrieving customers or saving changes.

Do not expose database exceptions, SQL statements, stack traces or connection details.

### Successful update

Display a confirmation message after the database transaction has committed.

For example:

"Oakwood Garage's price level has been changed from Bronze to Gold. The new discount is 20%."

Refresh the customer list or affected customer row.

### Failed update

Display a meaningful error message.

For example:

- "The selected customer could not be found."
- "The selected price level is invalid."
- "This customer's price level has changed. Please review the current account information."
- "The price level could not be updated. Please try again."

Do not display a success message if the update fails.

## 18. Staff dashboard integration

Update the existing staff dashboard where necessary.

Ensure the dashboard provides a prominent link to the completed customer management page.

Replace outdated placeholder messages stating that customer price-level management is not implemented.

Retain the existing CSV import functionality and navigation.

Do not introduce unnecessary dashboard analytics, reporting or additional management features.

Ensure the trade customer navigation does not contain staff management links.

Remember that hiding navigation links is not a substitute for server-side authorisation.

## 19. Suggested code organisation

Use the existing project structure and conventions.

Where appropriate, separate:

- Customer search validation.
- Customer listing queries.
- Price-level update validation.
- Customer management service.
- Database update and transaction logic.
- Audit logging, if implemented.
- Server actions or route handlers.
- Safe response types.
- Presentation components.

A possible structure is:

```text
src/
├── app/
│   └── staff/
│       └── customers/
│           ├── page.tsx
│           ├── actions.ts
│           └── components/
│               ├── customer-search.tsx
│               ├── customer-table.tsx
│               └── price-level-form.tsx
├── lib/
│   ├── pricing/
│   └── validation/
│       └── customer-management.ts
└── services/
    └── customer-management.ts

tests/
├── unit/
│   ├── customer-management-validation.test.ts
│   └── customer-management.test.ts
└── integration/
    └── customer-management.test.ts
```

This structure is illustrative rather than mandatory.

Reuse existing modules and components where appropriate.

Do not create unnecessary empty modules or generic repository frameworks.

Keep database access, authorisation and authoritative price-level update logic in server-only modules.

Only introduce client components where browser interactivity genuinely requires them.

## 20. Automated tests

Extend the existing Vitest infrastructure.

Prioritise meaningful tests that exercise actual business behaviour.

### Customer search validation tests

Test:

- Valid business-name search.
- Surrounding whitespace is trimmed.
- Empty search is accepted.
- Excessively long search terms are rejected.
- Bronze filter is accepted.
- Silver filter is accepted.
- Gold filter is accepted.
- All price levels filter is accepted.
- Unsupported filters are rejected.
- Invalid page numbers are rejected.
- Excessively large page numbers are handled safely.

### Customer listing tests

Where practical, use a dedicated PostgreSQL test database to verify:

- Existing customer accounts are returned.
- Business-name search is case-insensitive.
- Partial business-name matching works.
- Price-level filtering works.
- Search and filtering work together.
- Customers are ordered alphabetically.
- Pagination returns the correct subset of records.
- No matching customers returns an empty result set.
- SQL injection-like input cannot alter query behaviour.
- Password hashes and unrelated user information are excluded.

### Price-level update validation tests

Test:

- Valid customer ID is accepted.
- Missing customer ID is rejected.
- Malformed customer ID is rejected.
- Bronze is accepted.
- Silver is accepted.
- Gold is accepted.
- Unsupported price levels are rejected.
- Arbitrary discount percentages are rejected.
- Missing price level is rejected.
- Unexpected fields are rejected.
- Invalid concurrency information is rejected.

### Price-level update behaviour tests

Test:

- Bronze customer can be changed to Silver.
- Bronze customer can be changed to Gold.
- Silver customer can be changed to Bronze.
- Silver customer can be changed to Gold.
- Gold customer can be changed to Bronze.
- Gold customer can be changed to Silver.
- Non-existent customer is rejected.
- Unchanged price level does not cause a database mutation.
- Successful change updates the modification timestamp.
- Unrelated customer fields are preserved.
- Other customers' price levels remain unchanged.
- Product catalogue records remain unchanged.
- Stale concurrent updates are rejected.

### Authentication and authorisation tests

Test:

- Unauthenticated users cannot retrieve the staff customer list.
- Unauthenticated users cannot update a customer price level.
- CUSTOMER users cannot retrieve the staff customer list.
- CUSTOMER users cannot update their own price level.
- CUSTOMER users cannot update another customer's price level.
- STAFF users can retrieve the customer list.
- STAFF users can perform valid price-level updates.
- Browser-supplied role values cannot grant staff access.
- Browser-supplied staff IDs cannot override authenticated identity.
- Unexpected fields cannot modify customer roles or unrelated account information.

### Audit trail tests

If audit logging is implemented, test:

- Successful price-level change creates an audit record.
- Audit record contains the correct customer ID.
- Audit record contains the actual previous price level.
- Audit record contains the new price level.
- Audit record identifies the authenticated staff user.
- Audit record contains an appropriate timestamp.
- No-op updates do not create audit records.
- Cancelled changes do not create audit records.
- Unauthorised requests do not create successful-change audit records.
- A failed customer update does not create an audit record.
- A failed audit insert rolls back the customer update.
- Customers cannot retrieve audit history.

### Customer pricing integration tests

Verify that:

- A Bronze customer receives the existing 10% discount.
- Changing that customer to Silver causes subsequent searches to use the 15% discount.
- Changing that customer to Gold causes subsequent searches to use the 20% discount.
- The customer does not require a new authenticated session.
- Other customers continue to receive their own assigned discounts.
- The original product list prices remain unchanged.
- Stock availability remains unchanged.
- Customer-facing responses do not expose other customers' pricing.
- Customer-facing responses do not expose staff audit information.

Use independently calculated expected prices.

Do not calculate expected test values by calling the same production function being tested.

### Testing constraints

Never run destructive integration tests against the development or production database.

Use explicit test database configuration and safeguards.

Do not mock away the actual pricing, validation or authorisation logic being tested.

Do not claim that mocked database tests prove PostgreSQL transaction or concurrency behaviour.

Document any outstanding integration or browser-level verification requirements.

## 21. Security and data integrity requirements

Apply the following principles throughout:

- Server-side staff authentication.
- Independent server-side authorisation checks.
- Current staff identity derived from authenticated context.
- Validated target customer identifiers.
- Strict validation of supported price levels.
- No arbitrary discount percentages.
- No mass assignment of customer properties.
- Parameterised database queries.
- Explicit confirmation before changes.
- Stale-state protection.
- Database constraints.
- Transactional audit logging where implemented.
- Safe response types.
- No exposure of password hashes or authentication secrets.
- No exposure of unrelated customer information.
- No customer access to staff management operations.
- No shared caching of customer-specific prices.

Treat customer business names and search terms as untrusted text.

Do not use unsafe HTML injection.

Do not expose sensitive database information in error responses.

Do not claim that application-level audit records are tamper-proof against privileged database administrators.

Do not claim that manual and automated testing constitute a comprehensive security audit.

## 22. Documentation

Update `README.md` to include:

- Staff customer management functionality.
- Customer search and price-level filtering.
- Supported price levels and discount percentages.
- Price-level editing and confirmation workflow.
- Server-side authorisation.
- Input validation.
- Concurrent-change handling.
- Customer pricing data freshness.
- Audit logging, if implemented.
- Automated test instructions.
- Known limitations.
- Current implementation status.

Update `docs/development-log.md` with the Phase 5 implementation.

Record:

- Significant implementation decisions.
- Dependencies added, if any.
- Files created or modified.
- Database schema changes, if any.
- Actual problems encountered.
- Actual corrective actions.
- Tests executed and actual results.
- Outstanding issues.
- Security and data integrity limitations.

Do not invent AI mistakes, developer review activities or test results.

## 23. Development constraints

- Preserve the existing working application.
- Preserve authentication and authorisation functionality.
- Preserve the completed CSV import functionality.
- Preserve customer product search and server-side pricing.
- Preserve the existing Node.js 22 configuration.
- Preserve the existing database credentials.
- Do not recreate the database.
- Do not delete the PostgreSQL persistent volume.
- Do not modify the existing seed data unnecessarily.
- Avoid unnecessary database schema changes.
- Use non-destructive migrations for any necessary schema changes.
- Avoid unnecessary dependencies.
- Use TypeScript strict mode.
- Avoid the `any` type.
- Keep the implementation simple and readable.
- Do not suppress compiler, linting or testing errors.
- Do not create Git commits or push changes automatically.

Do not implement:

- Customer registration.
- Customer account creation or deletion.
- Password management.
- General customer profile editing.
- Arbitrary customer-specific discounts.
- Additional price levels.
- Bulk price-level updates.
- Product ordering.
- Payment processing.
- Email notifications.
- Real-time customer notifications.
- A generic auditing framework.

Prioritise the mandatory price-level management feature before optional enhancements.

## 24. Verification

After implementing customer price-level management, run the following commands where the environment permits:

```bash
pnpm lint
pnpm typecheck
pnpm test
pnpm build
```

Verify that all existing authentication, authorisation, CSV import, product search and pricing tests continue to pass.

Manually verify that a staff user can change a customer's price level and that an already authenticated customer receives the new prices on their next search.

Verify that other customers' prices remain unaffected.

Verify that unauthorised users cannot invoke the price-level update operation directly.

Do not perform destructive tests against the development database.

Do not claim successful verification of functionality that has not been exercised.

## 25. Completion summary

At the end of this phase, provide a concise summary containing:

1. Files created or modified.
2. Dependencies added and their purpose, if any.
3. Customer listing implementation.
4. Customer search and filtering approach.
5. Pagination approach.
6. Price-level editing and confirmation workflow.
7. Server-side validation.
8. Staff authentication and authorisation enforcement.
9. Database update implementation.
10. Concurrent-change protection.
11. Audit trail implementation, if completed.
12. Database migrations, if required.
13. Integration with existing customer pricing.
14. Cache handling and data freshness.
15. Actual lint, type-check, build and test results.
16. Manual verification instructions.
17. Known limitations and outstanding issues.

Stop after completing Phase 5.

Do not proceed to the final application-wide testing, security review, assessment documentation, client email or assessment reflection until explicitly instructed.