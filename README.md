# Ballykeel Motor Factors Trade Portal

A practical trade portal scaffold for the fictional Ballykeel Motor Factors, created for a Junior Developer assessment at Web Digital Innovations. The eventual application will let staff manage parts and trade accounts while authenticated trade customers search parts, check availability and see their account pricing.

## Technology

- Node.js 22, pnpm, Next.js 15 App Router, React and strict TypeScript
- Tailwind CSS, ESLint and Vitest
- PostgreSQL 16, Drizzle ORM and Drizzle Kit
- Zod and Papa Parse are included for later server-side validation and CSV import work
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

Auth.js uses encrypted JWT sessions in HTTP-only cookies, with an eight-hour maximum age and the library's secure, SameSite and CSRF defaults. The session contains only user ID, display name, role and customer account ID. Server-only helpers re-read the user's current role and customer association from PostgreSQL; customer account data is then selected by the account ID from that authenticated database record. Role-specific layouts protect `/staff/**` and `/trade/**`; customer pages never accept an account selector.

Unauthenticated navigation contains Home and Sign in. Staff see their dashboard, Upload Parts and Manage Customers; customers see their dashboard, Search Parts and My Account. Upload, customer management and product search remain placeholders.

For manual checks, sign in as `staff@ballykeel.example` or one of `oakwood@example.com`, `riverside@example.com`, and `munster@example.com` (all seeded accounts use the development-only password above). Confirm each lands on its role dashboard, try opening the opposite role's routes, view the customer account page, then sign out and retry a protected URL. Authentication and authorisation unit tests run with `pnpm test`; dedicated database integration tests require a separate `TEST_DATABASE_URL` ending in `_test`.

**Known limitations:** login rate limiting, account lockout, MFA, password recovery, audit logging and cross-device session revocation are not implemented. Browser-level route and logout flows still require manual verification. The existing session cookie is invalidated on logout; changing a role or deleting a user is enforced on the next server-side identity check.

## Current status

**Implemented:** Phase 1 scaffolding plus Phase 2 credentials authentication, eight-hour sessions, role-protected staff/customer routes, customer account isolation, role-specific navigation and account details.

**Not implemented:** CSV processing, product search, stock presentation, discounted-price calculations or customer price-level management.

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

1. Add validated CSV importing with malformed-row and duplicate reporting.
2. Add customer management and server-enforced price-level changes.
3. Add account-scoped part search, stock availability and server-side EUR pricing.
4. Add focused business-rule and database integration tests.

See [`docs/development-log.md`](docs/development-log.md) for the scaffolding and Phase 2 implementation records.
