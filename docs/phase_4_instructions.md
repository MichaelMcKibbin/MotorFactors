# Ballykeel Trade Portal — Phase 4: Product Search and Server-Side Pricing

## 1. Project context

You are acting as an AI software development assistant, helping me implement a practical software engineering assessment for a Junior Developer position at Irish B2B software and systems company.

The application is a trade customer portal for a fictional Irish automotive parts supplier, Ballykeel Motor Factors.

The following development phases have been completed:

- Phase 1: Project framework, database schema, seed data and testing infrastructure.
- Phase 2: Authentication, session management, role-based authorisation and customer account isolation.
- Phase 3: Staff CSV import, file and record validation, duplicate detection, secure import preview and confirmation, transactional database updates and error reporting.

All previous phase verification checklists have been completed successfully, and the existing code quality checks pass.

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

Implement authenticated trade customer product search, account-specific discounted pricing and stock availability.

At the end of this phase, a trade customer must be able to:

1. Sign in using their existing account.
2. Navigate to the product search page.
3. Search for products by part number or description.
4. View matching automotive parts.
5. View their own discounted trade price for each product.
6. Determine whether each product is in stock.
7. Navigate between pages of search results where necessary.

Prices must be calculated exclusively on the server using the customer's currently assigned price level.

A customer must never be able to retrieve another customer's account-specific pricing through the application.

Do not implement staff customer price-level management during this phase. That functionality belongs to Phase 5.

Do not implement shopping baskets, ordering, payment processing, invoicing or delivery functionality.

## 3. Review the existing implementation

Before making changes, inspect:

- `package.json`.
- `pnpm-workspace.yaml`.
- Existing Next.js configuration.
- Existing database schema.
- Drizzle ORM database connection.
- Existing product and customer tables.
- Existing price-level definitions.
- Existing authentication and authorisation helpers.
- Existing customer account retrieval logic.
- Existing currency conversion utilities.
- Existing customer dashboard and search page.
- Existing application layout and UI components.
- Existing CSV import functionality.
- Existing Vitest configuration and tests.
- README and development log.

Identify reusable functionality.

Use the actual existing database table names, column names, types and project conventions.

Do not assume that the current project structure exactly matches the original scaffolding specification.

Reuse existing price-level definitions and currency utilities where appropriate.

Avoid creating competing implementations of existing business rules.

Provide a brief implementation plan before proceeding.

## 4. Business requirements

Ballykeel Motor Factors has three fixed trade customer price levels.

| Price level | Discount from list price | Percentage payable |
|---|---:|---:|
| BRONZE | 10% | 90% |
| SILVER | 15% | 85% |
| GOLD | 20% | 80% |

All product prices are denominated in euros and exclude VAT.

The database stores product list prices in integer cents.

The customer's assigned price level determines their individual trade price.

Customers must not be able to choose or modify their own price level.

Staff price-level management will be implemented in the next development phase.

The current implementation must nevertheless support future price-level changes without requiring the customer to log out and log in again.

## 5. Customer authentication and authorisation

Product search functionality must be restricted to authenticated CUSTOMER users.

Reuse the existing server-side authentication and authorisation helpers.

Perform independent server-side authorisation checks for:

- Accessing the product search page.
- Executing a product search.
- Retrieving the current customer's price level.
- Returning customer-specific product pricing.

Do not rely solely on protected layouts, hidden navigation links or disabled buttons.

Reject:

- Unauthenticated requests.
- STAFF users attempting to access customer-only search functionality.
- Users with invalid or unrecognised roles.
- Customer users without a valid associated customer account.

The customer's identity and associated account must be determined exclusively from the authenticated session and verified database records.

Never trust a customer ID, user ID, role, price level or discount percentage supplied by the browser.

## 6. Current customer context

Retrieve the authenticated customer's current account information from PostgreSQL.

Use the existing customer account retrieval and authorisation helpers where practical.

The current customer context should contain only the information required for the operation, such as:

- Customer account ID.
- Business name.
- Current price level.

Do not retrieve all customer records.

Do not retrieve other customers' pricing information.

Do not expose password hashes or unrelated user information.

The authoritative price level must come from the current database record, not from:

- A browser-supplied value.
- A hidden form field.
- A URL parameter.
- Client-side state.
- Local storage.
- A stale session claim.

If the customer account is missing or its price level is invalid, reject the operation safely.

Do not silently default an invalid price level to Bronze, Silver, Gold or an undiscounted price.

## 7. Pricing service

Implement or extend a small, independently testable pricing service.

Centralise the fixed discount rules in one authoritative location.

Use meaningful names, such as:

- `getDiscountPercentage()`
- `calculateTradePriceCents()`
- `formatPriceEUR()`

Adapt these names to the existing project conventions.

The pricing calculation must accept:

- A validated product list price in integer cents.
- A recognised customer price level.

It must return the final discounted price in integer cents.

### Monetary arithmetic

Do not perform business calculations using floating-point euro amounts.

Use integer arithmetic for percentage calculations.

For non-negative integer-cent prices, an appropriate round-half-up calculation is:

```typescript
const payablePercentage = 100 - discountPercentage;

const tradePriceCents = Math.floor(
    (listPriceCents * payablePercentage + 50) / 100
);
```

This is an illustrative implementation. Ensure that the actual calculation is safe for the database column's supported numeric range.

If necessary, use BigInt or appropriate range validation to avoid exceeding JavaScript's safe integer limits.

Round the final payable price to the nearest cent, with half-cent values rounded upwards.

Do not round the discount amount separately before subtracting it from the list price.

Do not silently accept:

- Negative prices.
- Fractional cent values.
- NaN.
- Infinity.
- Unsafe integers.
- Unsupported price levels.

Zero-priced products are valid under the existing CSV import policy and should produce a trade price of zero.

### Example calculations

| List price | Bronze | Silver | Gold |
|---:|---:|---:|---:|
| €100.00 | €90.00 | €85.00 | €80.00 |
| €48.50 | €43.65 | €41.23 | €38.80 |
| €9.95 | €8.96 | €8.46 | €7.96 |
| €112.00 | €100.80 | €95.20 | €89.60 |
| €14.20 | €12.78 | €12.07 | €11.36 |
| €265.00 | €238.50 | €225.25 | €212.00 |
| €0.00 | €0.00 | €0.00 | €0.00 |

Use these examples as independent expected results in automated tests.

### Currency formatting

Format prices consistently using EUR and two decimal places.

Use the `en-IE` locale where appropriate.

For example:

```typescript
new Intl.NumberFormat("en-IE", {
    style: "currency",
    currency: "EUR"
});
```

Formatting may convert integer cents to euros for presentation purposes only.

Formatted monetary values must not subsequently be used as inputs to business calculations.

## 8. Product search requirements

Complete the existing `/trade/search` functionality.

Customers must be able to search by:

- Exact part number.
- Partial part number.
- Full or partial product description.

Searches should be case-insensitive.

Examples:

- `BRK-1042`
- `brk-1042`
- `BRK`
- `brake pads`
- `Ford Focus`
- `oil filter`
- `Toyota`

Use PostgreSQL and Drizzle ORM for server-side filtering.

Do not load the complete product catalogue into the browser and filter it using JavaScript.

Do not load the complete catalogue into server memory merely to perform simple database filtering.

Use parameterised database queries.

PostgreSQL `ILIKE` or an equivalent parameterised Drizzle ORM operation is appropriate.

Search both the part number and description using an OR condition.

Treat user-entered search terms as literal text.

Escape SQL pattern-matching wildcard characters such as `%` and `_`, together with the escape character itself, where necessary.

Do not allow user input to alter the structure of the database query.

Do not implement raw SQL by concatenating untrusted search terms.

Do not introduce Elasticsearch, external search services, full-text search infrastructure or fuzzy-search dependencies.

A straightforward database search is sufficient for the assessment.

## 9. Search input validation

Validate search parameters on the server using Zod or the existing validation infrastructure.

Use the following initial rules:

- Search term is a string.
- Trim surrounding whitespace.
- Minimum non-empty search length: 2 characters.
- Maximum search length: 100 characters.
- Preserve meaningful punctuation.
- Page number must be a positive integer.
- Page size is fixed at 20 records.

These are application design decisions rather than explicit assessment requirements.

An empty search should display an instructional state rather than automatically retrieving the entire product catalogue.

Reject invalid or excessive input safely.

Handle malformed URL parameters, including repeated parameters, without crashing.

Do not expose internal validation exceptions to the browser.

The only accepted search inputs should be the search term and page number.

Do not support browser-supplied customer identity, price-level or discount parameters.

## 10. Search result ordering

Use predictable and deterministic ordering.

Prefer the following order:

1. Exact case-insensitive part-number matches.
2. Remaining matching products ordered by part number.

Use a unique secondary ordering field if necessary to guarantee stable pagination.

Do not introduce complicated relevance-ranking algorithms.

Ensure ordering is applied at the database level before pagination.

## 11. Pagination

Implement simple server-side pagination.

Use a fixed page size of 20 products.

Return only the requested page of results.

Where practical, retrieve the total matching record count so the interface can display:

- Total matching products.
- Current page.
- Total pages.
- Previous page.
- Next page.

Preserve the current search term when navigating between pages.

Reset the page number to 1 when submitting a new search.

Handle page numbers beyond the available result range gracefully.

Avoid unbounded queries and unsafe numeric offsets.

Do not retrieve every matching product merely to calculate pagination metadata.

Offset-based pagination is sufficient for this assessment.

Document more advanced pagination or search indexing as possible future improvements if the catalogue grows significantly.

## 12. Search response and customer data isolation

Define an explicit, safe customer-facing search result type or data transfer object.

Each returned product should contain only the information required by the customer interface.

For example:

```typescript
type TradeProductSearchResult = {
    partNumber: string;
    description: string;
    tradePriceCents: number;
    inStock: boolean;
};
```

Adapt this example to the existing project conventions.

The response may also contain safe pagination metadata.

Do not return:

- Original list price.
- Exact stock quantity.
- Other customers' prices.
- Prices for all three price levels.
- Other customers' account details.
- Internal database identifiers unless genuinely necessary.
- Internal database timestamps.
- Complete database records.
- Password hashes.
- Authentication secrets.
- Internal SQL queries.

Calculate the trade price on the server before constructing the response.

Derive stock availability from the current stock quantity:

- Stock greater than zero: In stock.
- Stock equal to zero: Out of stock.

Return a boolean or equivalent safe availability value.

Do not return the exact stock quantity and merely hide it using CSS or client-side logic.

Do not return the original list price and calculate the discounted price in the browser.

Do not return Bronze, Silver and Gold prices together and select the appropriate value in the browser.

Ensure sensitive fields are not exposed through:

- JSON responses.
- React Server Component payloads.
- Client component props.
- Hidden HTML elements.
- Browser-accessible application state.
- Shared caches.

Use explicit field selection and response mapping rather than spreading complete database objects into customer-facing responses.

## 13. Server-side caching and data freshness

Customer-specific pricing must not be stored in a shared application cache.

Ensure search results are generated for the currently authenticated customer.

Use the appropriate dynamic rendering and caching controls for the installed Next.js version.

If using a route handler, ensure customer-specific responses cannot be cached by shared intermediaries.

Do not statically generate customer-specific search pages.

Do not use a cache keyed only by the search term.

Do not reuse one customer's calculated search results for another customer.

Product search results must reflect committed CSV import changes on subsequent searches or page refreshes.

Customer price-level changes must also be reflected on subsequent searches or page refreshes without requiring a new login.

Avoid unnecessary caching complexity.

For the assessment, querying the current database state for each search is acceptable.

## 14. Customer search page

Complete the existing `/trade/search` page.

Preserve the application's current visual design, branding, responsive layout and accessibility conventions.

### Page heading

"Search Automotive Parts"

Suggested introductory text:

"Search by part number or product description to view your current trade price and stock availability."

### Account context

Display a concise indication of the authenticated customer's business name and current price level.

For example:

"Oakwood Garage — Bronze Trade Account"

If displaying the discount percentage, retrieve it from the authoritative server-side pricing rules.

Do not display information about other customers or their price levels.

Reuse the existing account information components where appropriate.

### Search form

Provide:

- Accessible search input.
- Search button.
- Clear or reset search option.
- Helpful placeholder text.
- Submission or loading state.
- Validation feedback.

Suggested placeholder:

"Enter a part number or description..."

Allow searches to be submitted using the Enter key.

Use a straightforward form-based search rather than implementing live autocomplete or search-as-you-type functionality.

A GET-based search using URL search parameters is acceptable because product search is a read-only operation.

Use the existing Next.js conventions for navigation and form submission.

### Initial state

Before a search has been submitted, display helpful instructions.

For example:

"Enter a part number, vehicle model or product description to find matching products."

Optional example search terms:

- BRK-1042
- Brake pads
- Oil filter

Do not automatically expose the complete product catalogue.

### Results summary

Display the search term and number of matching products.

For example:

"3 products found for 'brake'."

Ensure user-entered text is rendered safely.

### Results table

Display the following columns:

- Part number.
- Description.
- Your trade price.
- Availability.

Clearly label prices as excluding VAT.

Use consistent EUR formatting.

Use clear availability indicators:

- In stock.
- Out of stock.

Do not rely solely on colour to communicate stock availability.

Out-of-stock products should remain visible in search results.

Do not provide ordering or purchasing controls.

Use a responsive table or equivalent mobile-friendly presentation.

### No results state

Display a helpful message when no products match.

For example:

"No matching products were found. Try a different part number or a shorter product description."

Do not treat an empty result set as an application error.

### Error state

Display safe, user-friendly feedback if the search cannot be completed.

For example:

"We couldn't complete your search at the moment. Please try again."

Do not expose database connection strings, SQL statements, stack traces or sensitive account information.

### Pagination controls

Provide simple previous and next page controls.

Display the current page and total pages where appropriate.

Disable navigation beyond the available page range.

Preserve the current search term.

## 15. Customer dashboard integration

Update the existing trade customer dashboard where necessary.

Ensure the dashboard provides a prominent link to the completed product search page.

Replace any outdated placeholder messages stating that product search is not implemented.

Retain the existing customer account page and navigation.

Do not introduce unnecessary dashboard statistics, catalogue analytics or additional business features.

Ensure staff navigation and staff functionality remain unchanged.

## 16. Integration with CSV imports

The product search functionality must use the same PostgreSQL parts table updated by the Phase 3 CSV import functionality.

Do not introduce a separate product catalogue or duplicate product data.

Verify that:

- Newly imported products can be found through customer search.
- Updated product descriptions are reflected in search results.
- Updated list prices produce updated customer trade prices.
- Updated stock quantities produce updated availability indicators.
- Rejected CSV records do not affect search results.
- Cancelled CSV imports do not affect search results.
- Products absent from an imported CSV remain searchable.

No application restart, database migration or database reseeding should be required for committed catalogue changes to appear in subsequent searches.

## 17. Suggested code organisation

Use the existing project structure and conventions.

Where appropriate, separate:

- Price-level business rules.
- Monetary calculations.
- Currency formatting.
- Search input validation.
- Database search queries.
- Customer-specific search service.
- Safe response types.
- Presentation components.

A possible structure is:

```text
src/
├── app/
│   └── trade/
│       └── search/
│           ├── page.tsx
│           └── components/
│               ├── search-form.tsx
│               ├── search-results.tsx
│               └── pagination.tsx
├── lib/
│   ├── pricing/
│   │   ├── discounts.ts
│   │   └── currency.ts
│   └── validation/
│       └── product-search.ts
└── services/
    └── product-search.ts

tests/
├── unit/
│   ├── pricing.test.ts
│   ├── product-search-validation.test.ts
│   └── product-search.test.ts
└── integration/
    └── product-search.test.ts
```

This structure is illustrative rather than mandatory.

Reuse existing modules where appropriate.

Do not create unnecessary empty files, generic repositories or abstraction layers.

Keep database access, customer account retrieval and authoritative pricing in server-only modules.

Only introduce client components where browser interactivity genuinely requires them.

## 18. Automated tests

Extend the existing Vitest infrastructure.

Prioritise meaningful tests that exercise actual business behaviour.

### Price-level tests

Test:

- Bronze discount is 10%.
- Silver discount is 15%.
- Gold discount is 20%.
- Invalid price levels are rejected.
- Price-level rules have a single authoritative implementation.

### Price calculation tests

Test:

- €100.00 produces €90.00 for Bronze.
- €100.00 produces €85.00 for Silver.
- €100.00 produces €80.00 for Gold.
- €48.50 produces €41.23 for Silver.
- €9.95 produces €8.96 for Bronze.
- €9.95 produces €8.46 for Silver.
- €9.95 produces €7.96 for Gold.
- €0.00 produces €0.00 for all price levels.
- Half-cent values are rounded upwards.
- Values below a half-cent boundary are rounded downwards.
- Values above a half-cent boundary are rounded upwards.
- Negative prices are rejected.
- Fractional cent values are rejected.
- NaN and Infinity are rejected.
- Unsafe or out-of-range numeric values are rejected.
- Unsupported price levels are rejected.

Use independently calculated expected results.

Do not calculate expected test values by calling the same production function being tested.

### Currency formatting tests

Test:

- Integer cents are formatted as euros.
- Prices display two decimal places.
- Zero prices are formatted correctly.
- Larger monetary amounts are formatted appropriately.

### Search validation tests

Test:

- Valid part-number search.
- Valid description search.
- Surrounding whitespace is trimmed.
- Empty search is handled appropriately.
- Search below minimum length is rejected.
- Search above maximum length is rejected.
- Valid page number is accepted.
- Negative page number is rejected.
- Zero page number is rejected.
- Fractional page number is rejected.
- Invalid numeric input is rejected.
- Excessively large page numbers are handled safely.
- Malformed or repeated query parameters are handled safely.

### Search behaviour tests

Where practical, use a dedicated PostgreSQL test database to test:

- Exact part-number matching.
- Partial part-number matching.
- Case-insensitive part-number matching.
- Partial description matching.
- Case-insensitive description matching.
- Exact part-number matches appear first.
- Results have deterministic ordering.
- No matching products returns an empty result set.
- Pagination returns the correct subset of records.
- Search terms containing apostrophes are handled safely.
- SQL wildcard characters are treated as literal search text.
- SQL injection-like input cannot alter query behaviour.
- Out-of-stock products remain searchable.

### Stock availability tests

Test:

- Stock greater than zero returns in-stock status.
- Zero stock returns out-of-stock status.
- Exact stock quantity is excluded from customer-facing results.

### Authentication and authorisation tests

Test:

- Unauthenticated users cannot execute a protected product search.
- STAFF users cannot execute customer-only product searches.
- Valid CUSTOMER users can execute product searches.
- Customer users without valid associated accounts are rejected.
- Browser-supplied customer IDs cannot override authenticated identity.
- Browser-supplied price levels cannot override the database price level.
- Browser-supplied discount percentages cannot override server-side pricing.
- Invalid customer price levels are rejected safely.

### Customer isolation tests

Use at least two seeded customer accounts with different price levels.

Prefer testing all three price levels.

Verify that:

- Bronze customers receive Bronze prices.
- Silver customers receive Silver prices.
- Gold customers receive Gold prices.
- The same product produces the appropriate different prices for different authenticated customers.
- One customer's search response contains no other customer's pricing.
- Customer-facing responses do not include original list prices.
- Customer-facing responses do not include exact stock quantities.
- Customer-facing responses do not contain password hashes or unrelated database fields.
- Searching as one customer does not cause another customer to receive cached pricing.

### Data freshness tests

Where practical, verify against a dedicated PostgreSQL test database that:

- A product price change is reflected in subsequent searches.
- A stock quantity change is reflected in subsequent searches.
- A newly inserted product is searchable.
- A customer's changed price level is reflected without requiring a new session.

For the final scenario, simulate a price-level change directly in the isolated test database. Do not implement the Phase 5 staff interface yet.

### Testing constraints

Never run destructive integration tests against the development or production database.

Use explicit test database configuration and safeguards.

Do not mock away the actual pricing or authorisation behaviour being tested.

Do not claim that mocked database tests prove PostgreSQL query behaviour.

Do not claim that service-level tests prove browser-level security or caching behaviour.

Document any outstanding integration or browser-level verification requirements.

## 19. Security requirements

Apply the following principles throughout:

- Server-side authentication.
- Server-side authorisation.
- Customer identity derived from authenticated context.
- Current price level retrieved from PostgreSQL.
- Server-side price calculation.
- Explicit safe response types.
- Parameterised database queries.
- Validated and bounded search input.
- Bounded search result sizes.
- Safe rendering of product descriptions.
- No exposure of other customers' account information.
- No exposure of other customers' calculated prices.
- No exposure of original list prices.
- No exposure of exact stock quantities.
- No shared caching of customer-specific results.
- No unnecessary logging of sensitive account or pricing information.

Treat imported product descriptions as untrusted text.

Do not use unsafe HTML injection.

Do not expose sensitive database information in error responses.

Do not claim that the application prevents customers from voluntarily sharing their own prices outside the system.

The application's responsibility is to prevent unauthorised access to another customer's pricing through the portal.

## 20. Performance and scope

Keep the implementation proportionate to a small trade customer portal.

Use efficient database queries and retrieve only necessary fields.

Use existing indexes where appropriate.

Do not introduce new infrastructure solely for product search.

Do not add database indexes without considering the actual query pattern.

Recognise that leading-wildcard description searches may require additional indexing strategies for a substantially larger product catalogue.

Potential future enhancements may include:

- PostgreSQL trigram indexes.
- Full-text search.
- Search autocomplete.
- Advanced product filtering.
- Product categories.
- Vehicle compatibility information.
- Product images.
- Manufacturer references.
- Stock reservation.
- Customer-specific negotiated discounts.

Do not implement these enhancements during this phase.

## 21. Documentation

Update `README.md` to include:

- Customer product search functionality.
- Supported search methods.
- Search input limits.
- Pagination behaviour.
- Price levels and discount percentages.
- Integer-cent monetary calculations.
- Rounding policy.
- Server-side pricing architecture.
- Customer data isolation.
- Stock availability behaviour.
- Integration with CSV imports.
- Automated test instructions.
- Known limitations.
- Current implementation status.

Update `docs/development-log.md` with the Phase 4 implementation.

Record:

- Significant implementation decisions.
- Dependencies added, if any.
- Files created or modified.
- Actual problems encountered.
- Actual corrective actions.
- Tests executed and actual results.
- Outstanding issues.
- Security and performance limitations.

Do not invent AI mistakes, developer review activities or test results.

## 22. Development constraints

- Preserve the existing working application.
- Preserve authentication and authorisation functionality.
- Preserve the completed CSV import functionality.
- Preserve the existing Node.js 22 configuration.
- Preserve the existing database credentials.
- Do not recreate the database.
- Do not delete the PostgreSQL persistent volume.
- Do not modify the existing seed data unnecessarily.
- Avoid unnecessary database schema changes.
- Avoid unnecessary dependencies.
- Use TypeScript strict mode.
- Avoid the `any` type.
- Keep the implementation simple and readable.
- Do not suppress compiler, linting or testing errors.
- Do not introduce features belonging to later development phases.
- Do not create Git commits or push changes automatically.

If a schema change is genuinely necessary, explain the reason and use a non-destructive Drizzle migration.

## 23. Verification

After implementing product search and server-side pricing, run the following commands where the environment permits:

```bash
pnpm lint
pnpm typecheck
pnpm test
pnpm build
```

Verify that all existing authentication, authorisation and CSV import tests continue to pass.

Verify the expected pricing examples using independent test values.

Verify that the current product catalogue can be searched successfully.

Verify that customer-facing search responses contain only the intended safe fields.

Do not perform destructive tests against the development database.

Do not claim successful verification of functionality that has not been exercised.

## 24. Completion summary

At the end of this phase, provide a concise summary containing:

1. Files created or modified.
2. Dependencies added and their purpose, if any.
3. Product search implementation.
4. Search validation and pagination approach.
5. Database query approach.
6. Price-level business rules.
7. Integer-cent pricing calculation and rounding policy.
8. Customer authentication and authorisation enforcement.
9. Customer pricing isolation.
10. Customer-facing response structure.
11. Stock availability implementation.
12. Caching and data freshness approach.
13. Integration with existing CSV imports.
14. Actual lint, type-check, build and test results.
15. Manual verification instructions.
16. Known limitations and outstanding issues.

Stop after completing Phase 4.

Do not proceed to staff customer price-level management or other subsequent development phases until explicitly instructed.