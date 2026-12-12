# Ballykeel Motor Factors Trade Portal

A practical trade portal scaffold for the fictional Ballykeel Motor Factors, created for a Junior Developer assessment at Web Digital Innovations. The eventual application will let staff manage parts and trade accounts while authenticated trade customers search parts, check availability and see their account pricing.

## Technology

- Node.js 22, pnpm, Next.js 15 App Router, React and strict TypeScript
- Tailwind CSS, ESLint and Vitest
- PostgreSQL 16, Drizzle ORM and Drizzle Kit
- Zod and Papa Parse validate and parse staff CSV imports on the server
- bcryptjs is used by the development seed to hash test-account passwords

## Prerequisites

- Node.js 22.x and Corepack (or pnpm 10.28.2)
- Docker with Docker Compose for the local PostgreSQL database

## Setup

1. Enable the pinned package manager and install dependencies:

   ```sh
   corepack enable
   pnpm install
   ```

2. Copy `.env.example` to `.env`. Set `POSTGRES_PASSWORD` to a local development password and set `DATABASE_URL` to use the same credentials and host port. If you change `POSTGRES_PORT`, update the port in `DATABASE_URL` too.

3. Start PostgreSQL:

   ```sh
   docker compose up -d db
   docker compose ps
   ```

4. Generate migrations after schema changes, apply them, and seed development data:

   ```sh
   pnpm db:generate
   pnpm db:migrate
   pnpm db:seed
   ```

   The seed is repeatable and is blocked when `NODE_ENV=production`. Its development-only test accounts all use the password `BallykeelDev!2026`; never reuse this password outside local development. Passwords are hashed before they are stored.

5. Start the application:

   ```sh
   pnpm dev
   ```

   Visit [http://localhost:3000](http://localhost:3000).

## Commands

| Command | Purpose |
| --- | --- |
| `pnpm dev` | Start the development server |
| `pnpm build` | Create a production build |
| `pnpm start` | Serve the production build |
| `pnpm lint` | Run ESLint |
| `pnpm typecheck` | Run TypeScript checks |
| `pnpm test` | Run unit tests once, without a database |
| `pnpm test:watch` | Run unit tests in watch mode |
| `pnpm test:integration` | Run integration tests against a separately configured test database |
| `pnpm db:generate` | Generate Drizzle migrations |
| `pnpm db:migrate` | Apply migrations |
| `pnpm db:seed` | Seed local development data |
| `pnpm db:studio` | Open Drizzle Studio |

Integration tests require `TEST_DATABASE_URL` to use a local PostgreSQL URL and reference a database whose name ends in `_test`. Their setup rejects production mode, rejects the configured application database, and replaces `DATABASE_URL` with the validated test URL before test modules run. Do not point the test URL at development or production data.

## Authentication and authorization

Phase 2 uses Auth.js (`next-auth` v5) with its Credentials provider and the existing PostgreSQL `users` and `customers` tables. Credentials are checked on the server, email addresses are trimmed and lower-cased, and `bcryptjs` verifies the stored bcrypt hashes. Development accounts are seeded by `pnpm db:seed`; all four accounts use the development-only password `BallykeelDev!2026`.

Configure `AUTH_SECRET` in `.env` before running the application. Generate a strong value with:

```sh
node -e "console.log(require('node:crypto').randomBytes(32).toString('base64'))"
```

Keep the generated value private and server-side; never use a `NEXT_PUBLIC_` prefix. `.env.example` contains a placeholder, not a usable secret.

For a local production-mode run (`pnpm start`), set `AUTH_URL` to the canonical local origin, such as `http://localhost:3000`. In deployment, configure the actual trusted HTTPS origin and trusted proxy/host handling.

Auth.js uses encrypted JWT sessions in HTTP-only cookies, with an eight-hour maximum age and the library's secure, SameSite and CSRF defaults. The session contains only user ID, display name, role and customer account ID. Server-only helpers re-read the user's current role and customer association from PostgreSQL; customer account data is then selected by the account ID from that authenticated database record. Role-specific layouts protect `/staff/**` and `/trade/**`; customer pages never accept an account selector.

Unauthenticated navigation contains Home and Sign in. Staff see their dashboard, Upload Parts and Manage Customers; customers see their dashboard, Search Parts and My Account.

For manual checks, sign in as `staff@ballykeel.example` or one of `oakwood@example.com`, `riverside@example.com`, and `munster@example.com` (all seeded accounts use the development-only password above). Confirm each lands on its role dashboard, try opening the opposite role's routes, view the customer account page, then sign out and retry a protected URL. Authentication and authorisation unit tests run with `pnpm test`; dedicated database integration tests require a separate `TEST_DATABASE_URL` ending in `_test`.

**Known limitations:** login rate limiting, account lockout, MFA, password recovery, audit logging and cross-device session revocation are not implemented. The existing session cookie is invalidated on logout; changing a role or deleting a user is enforced on the next server-side identity check.

## Importing a product catalogue

Sign in as staff and choose **Upload Parts**. Select a UTF-8 `.csv` file and choose **Validate and Preview**. The server validates the original file and shows proposed new, updated, unchanged and rejected records, including warnings and previous values for updates. Record numbers count data records, not physical file lines; the preview has pages of 50 records. Nothing is written during preview. Cancel to discard it or explicitly confirm to apply the valid, non-conflicting changes.

The required headers are `part_number`, `description`, `list_price`, and `stock`, in any order. Additional columns are ignored with a warning. Files are limited to 5 MiB and 10,000 data records; comma delimiters, quoted values, UTF-8 BOMs, CRLF and LF are supported. Part numbers are trimmed and uppercased (up to 100 characters), descriptions are trimmed (up to 1,000 characters), prices must be non-negative decimal euros with at most two decimal places, and stock must be a non-negative whole number. Prices and stock must fit PostgreSQL's signed 32-bit integer range after prices are converted exactly to cents. A zero price generates a warning.

Every occurrence of a repeated normalized part number is rejected, even when another occurrence has a separate validation error. Existing part numbers are updates, not CSV duplicates. Missing or invalid fields and malformed record widths are reported per record; invalid headers, encoding, file size, record count or unreliable CSV quoting reject the file. Rejected records are excluded from confirmation.

The browser resubmits the original file on confirmation. The server repeats validation and checks a 15-minute signed preview token bound to the file, staff user and relevant catalogue state. It then locks the catalogue against concurrent writers, rechecks staff access and the catalogue state, and applies all accepted inserts and updates in one database transaction. Unchanged products are not updated and products omitted from the CSV are never deleted. If the catalogue has changed, preview again. No uploaded files are stored permanently.

Demonstration files (not imported automatically):

- `sample-data/parts.csv`: original assessment data plus additional records, including intentional invalid and duplicate records.
- `sample-data/parts-valid.csv`: valid existing and new products, zero stock and quoted descriptions.
- `sample-data/parts-update.csv`: separate price, stock and description changes, an unchanged product and two new products, based on the original seed.
- `sample-data/parts-additional-and-changed.csv`: ten new products and price or stock changes to the five seeded products.
- `sample-data/parts-invalid.csv`: missing/invalid values, normalized duplicate numbers and a zero-price warning.
- `sample-data/parts-invalid-headers.csv`: missing required header.

Sample classifications depend on the current catalogue; after importing a sample, preview results will change. `pnpm test` covers parsing, validation, duplicate handling, preview classification, token integrity and route authorization. PostgreSQL transaction/rollback and browser end-to-end flows still need verification against a dedicated test database and a browser. The preview cannot detect every business mistake; price thresholds, audit history, rollback and approval workflows are not implemented.

## Customer product search and pricing

Sign in as a trade customer and select **Search Parts**. Search by full or partial part number or description; matching is case-insensitive and `%`, `_` and backslash are treated as literal characters. Empty searches show instructions. Search terms are trimmed and must contain 2–100 characters; pages contain at most 20 products, with exact part-number matches first and deterministic ordering thereafter. Page numbers must be positive integers up to 50,001; refine the search if more pages would be needed.

The server checks the current authenticated customer's database account and current price level on every search. The fixed discounts are Bronze 10%, Silver 15% and Gold 20%. Prices are calculated from integer list-price cents, rounding the final payable price to the nearest cent with half-cent amounts rounded up. Displayed EUR prices exclude VAT. The customer receives only part number, description, their trade price and an in-stock/out-of-stock indicator—not the list price or exact stock quantity. No customer ID, price level or discount supplied in a URL is used for pricing.

Searches read the same PostgreSQL parts table as CSV imports. Committed changes and current price levels are read again on subsequent searches without a new login. Search pages are dynamically rendered rather than shared-cached. `pnpm test` covers pricing examples, validation, customer authorization and safe result mapping. PostgreSQL query and browser-level isolation should also be verified in a dedicated test environment.

For manual verification, sign in as each seeded customer and search for `BRK-1042`; compare the displayed trade prices and try a partial description search, a no-result term, pagination and an out-of-stock item. After a staff import, repeat a search to check updated prices and availability. Do not import sample data unless catalogue changes are intended.

Leading-wildcard searches may need a PostgreSQL trigram index or another search strategy for a much larger catalogue. Advanced search is not implemented.

## Staff customer price-level management

Sign in as staff and choose **Manage Customers**. Search by business name and/or filter by price level; matching is case-insensitive and treats `%`, `_` and backslash literally. An empty search lists customers. Results are ordered by business name and ID, 20 per page. Search text is limited to 100 characters and pages to 50,001. Submitting the search resets pagination.

Select **Change Price Level**, choose Bronze (10%), Silver (15%) or Gold (20%), then review and explicitly confirm. Cancel leaves the account unchanged. An unchanged selection does not update the account or its timestamp. A successful change updates only the price level and modification timestamp. The server independently rechecks staff access, validates the customer UUID and strictly accepts only the expected and proposed supported levels; arbitrary percentages and extra fields are rejected. The update endpoint checks the request origin.

The update is conditional on the expected previous price level. If another staff member changes it first, the update is rejected and the list is refreshed. This simple check cannot detect a change that went from the original level to another level and back again before confirmation. There is no price-level audit history. Staff and customer pages are dynamically rendered, and each customer search and account refresh retrieves the current database price level; no new customer login is needed.

To verify manually using a dedicated test database, keep a customer signed in, search for a part, then sign in as staff in a separate browser session and change that customer's price level. Refresh the customer's search and account page, compare the discount and price, and confirm another customer's price is unchanged. Check cancellation, no-op selection, stale confirmation in two staff sessions, and a direct update attempt as a customer. Avoid changing shared development data unintentionally.

`pnpm test` covers customer-management validation, authorization, update outcomes and the conditional query. Database-backed concurrent updates and complete browser flows still require verification against an isolated test database; mocked service tests do not establish PostgreSQL concurrency behavior.

## Current status

**Implemented:** Phase 1 scaffolding, Phase 2 authentication and authorization, Phase 3 staff CSV import, Phase 4 customer product search and server-side pricing, and Phase 5 staff customer price-level management.

**Not implemented:** price-level audit history, ordering and other later-phase functionality.

## Project structure

```text
src/
  app/                 App Router pages, shared layout and styles
  db/                  Drizzle schema, client and development seed
tests/
  unit/                Database-free unit tests
  integration/          Integration-test database guard
drizzle/                Generated migrations
sample-data/            Assessment CSV sample
docs/                   Development log
```

## Planned functionality

1. Add database integration tests and further business-rule tests.

See [`docs/development-log.md`](docs/development-log.md) for the scaffolding and Phase 2 implementation records.
