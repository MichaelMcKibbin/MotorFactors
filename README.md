# Ballykeel Motor Factors Trade Portal

A trade portal for the fictional Ballykeel Motor Factors, created for a Junior Developer assessment at Web Digital Innovations. Staff import parts and manage trade accounts; authenticated customers search parts, check availability and see their account pricing.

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
   pnpm install --frozen-lockfile
   ```

2. Copy `.env.example` to `.env`. Set `POSTGRES_PASSWORD` to a local development password and set `DATABASE_URL` to use the same credentials and host port. If you change `POSTGRES_PORT`, update the port in `DATABASE_URL` too.

3. Start PostgreSQL:

   ```sh
   docker compose up -d db
   docker compose ps
   ```

4. Apply the committed migrations and optionally seed demonstration data.
   The seed requires an explicit opt-in and accepts only a local `ballykeel`
   or `ballykeel_test` database. In PowerShell:

   ```powershell
   pnpm db:migrate
   $env:ALLOW_DEMO_SEED = "true"
   pnpm db:seed
   Remove-Item Env:ALLOW_DEMO_SEED
   ```

   Generate migrations with `pnpm db:generate` only after changing the schema;
   review generated SQL before applying it. The seed is blocked in production,
   inserts only missing records and rejects conflicting demonstration
   identities. It preserves existing user passwords and roles, customer
   price levels, and product details; it does not reset existing accounts.
   Newly created development-only accounts use `BallykeelDev!2026`; never
   reuse this password outside local development. Passwords are hashed.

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
| `pnpm test:coverage` | Run unit tests with terminal and HTML coverage in `coverage/` |
| `pnpm test:integration` | Run integration tests against a separately configured test database |
| `pnpm db:generate` | Generate Drizzle migrations |
| `pnpm db:migrate` | Apply migrations |
| `pnpm db:seed` | Seed local development data |
| `pnpm db:studio` | Open Drizzle Studio |

### Isolated PostgreSQL integration tests

The test service has disposable storage and does not use the development
volume. Its database is fixed to `ballykeel_test`, bound to localhost port
5433. Set a test-only username and password different from development
credentials. The following PowerShell session uses example credentials for
the disposable local container only:

```powershell
$env:TEST_POSTGRES_USER = "ballykeel_test_user"
$env:TEST_POSTGRES_PASSWORD = "local-test-only-password"
$env:TEST_DATABASE_URL = "postgresql://ballykeel_test_user:local-test-only-password@127.0.0.1:5433/ballykeel_test"
$env:DATABASE_URL = (pnpm node -r dotenv/config -e 'process.stdout.write(process.env.DATABASE_URL)')
docker compose -p motorfactors-phase6-test -f compose.test.yaml up -d --wait
docker compose -p motorfactors-phase6-test -f compose.test.yaml ps
pnpm test:integration
docker compose -p motorfactors-phase6-test -f compose.test.yaml down
```

The `DATABASE_URL` assignment reads the configured development URL for
comparison; do not print it. If already exported, confirm it is the real
application destination. Keep the environment variables in the same terminal
for Docker Compose and tests. The guard requires both URLs, local hosts,
explicit credentials, a different test username, an exact `ballykeel_test`
database, and no URL query options. It normalizes local aliases and default
ports, rejects production mode and compares the destinations. It checks the
connected test database and user before migrations or fixture cleanup. Test
credentials must not be valid on the development server. Integration tests
apply committed migrations and truncate test tables; **never** point them at
development or production data. Ensure port 5433 is not already occupied by
another database. For CI, configure an isolated local service and a distinct
application destination explicitly; the same guard applies.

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

For manual checks, sign in as `staff@ballykeel.example` or one of `oakwood@example.com`, `riverside@example.com`, and `munster@example.com` (newly seeded accounts use the development-only password above). Confirm each lands on its role dashboard, try opening the opposite role's routes, view the customer account page, then sign out and retry a protected URL. Authentication and authorisation unit tests run with `pnpm test`; integration tests require the separate database described above.

**Known limitations:** login rate limiting, account lockout, MFA, password recovery and cross-device session revocation are not implemented. Unknown users incur a dummy bcrypt comparison, which reduces an obvious timing difference but cannot eliminate all timing side channels. The existing session cookie is invalidated on logout; changing a role or deleting a user is enforced on the next server-side identity check.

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

Sample classifications depend on the current catalogue; after importing a sample, preview results will change. `pnpm test` covers parsing, validation, duplicate handling, preview classification, token integrity and route authorization. The isolated PostgreSQL suite exercises import transactions and rollback; browser end-to-end flows still need manual verification. The preview cannot detect every business mistake; price thresholds, import audit history, rollback of completed imports and approval workflows are not implemented.

## Customer product search and pricing

Sign in as a trade customer and select **Search Parts**. Search by full or partial part number or description; matching is case-insensitive and `%`, `_` and backslash are treated as literal characters. Empty searches show instructions. Search terms are trimmed and must contain 2–100 characters; pages contain at most 20 products, with exact part-number matches first and deterministic ordering thereafter. Page numbers must be positive integers up to 50,001; refine the search if more pages would be needed.

The server checks the current authenticated customer's database account and current price level on every search. The fixed discounts are Bronze 10%, Silver 15% and Gold 20%. Prices are calculated from integer list-price cents, rounding the final payable price to the nearest cent with half-cent amounts rounded up. Displayed EUR prices exclude VAT. The customer receives only part number, description, their trade price and an in-stock/out-of-stock indicator—not the list price or exact stock quantity. No customer ID, price level or discount supplied in a URL is used for pricing.

Searches read the same PostgreSQL parts table as CSV imports. Committed changes and current price levels are read again on subsequent searches without a new login. Search pages are dynamically rendered rather than shared-cached. `pnpm test` covers pricing examples, validation, customer authorization and safe result mapping. PostgreSQL query and browser-level isolation should also be verified in a dedicated test environment.

For manual verification, sign in as each seeded customer and search for `BRK-1042`; compare the displayed trade prices and try a partial description search, a no-result term, pagination and an out-of-stock item. After a staff import, repeat a search to check updated prices and availability. Do not import sample data unless catalogue changes are intended.

Leading-wildcard searches may need a PostgreSQL trigram index or another search strategy for a much larger catalogue. Advanced search is not implemented.

## Staff customer price-level management

Sign in as staff and choose **Manage Customers**. Search by business name and/or filter by price level; matching is case-insensitive and treats `%`, `_` and backslash literally. An empty search lists customers. Results are ordered by business name and ID, 20 per page. Search text is limited to 100 characters and pages to 50,001. Submitting the search resets pagination.

Select **Change Price Level**, choose Bronze (10%), Silver (15%) or Gold (20%), then review and explicitly confirm. Cancel leaves the account unchanged. An unchanged selection does not update the account or its timestamp. A successful change updates only the price level and modification timestamp. The server independently rechecks staff access, validates the customer UUID and strictly accepts only the expected and proposed supported levels; arbitrary percentages and extra fields are rejected. The update endpoint checks the request origin.

The update is conditional on the expected customer record version. A successful
change increments the version and atomically records the authoritative old
and new levels, staff user and timestamp in `customer_price_level_history`.
Stale confirmations, including an intervening change back to the original
level, are rejected. The staff page shows the 50 most recent changes; no
historical changes are fabricated, and database administrators can alter
records. Staff and customer pages are dynamically rendered, and each
customer search and account refresh retrieves the current database price
level; no new customer login is needed.

To verify manually using a dedicated test database, keep a customer signed in, search for a part, then sign in as staff in a separate browser session and change that customer's price level. Refresh the customer's search and account page, compare the discount and price, and confirm another customer's price is unchanged. Check cancellation, no-op selection, stale confirmation in two staff sessions, and a direct update attempt as a customer. Avoid changing shared development data unintentionally.

`pnpm test` covers customer-management validation, authorization and update outcomes. `pnpm test:integration` exercises real PostgreSQL concurrency, version changes and audit rollback. Browser flows still require manual verification.

## Current status

**Implemented:** authentication and authorization, staff CSV import, customer search and pricing, staff customer price-level management and price-level audit history.

**Not implemented:** ordering and other later-phase functionality.

## Project structure

```text
src/
  app/                 App Router pages, shared layout and styles
  db/                  Drizzle schema, client and development seed
tests/
  unit/                Database-free unit tests
  integration/          Guarded PostgreSQL integration tests
drizzle/                Generated migrations
sample-data/            Assessment CSV sample
docs/                   Development log
```

## Planned functionality

1. Complete manual browser verification and review deployment readiness.

See [`docs/development-log.md`](docs/development-log.md) for the scaffolding and Phase 2 implementation records.
