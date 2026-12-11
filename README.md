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

## Current status

**Implemented:** responsive public landing and navigation, clearly labelled placeholder pages, PostgreSQL/Drizzle schema and migration setup, repeatable hashed development seed, sample CSV, environment and Docker Compose configuration, and unit/integration test configuration.

**Not implemented:** authentication, authorization, CSV processing, product search, stock presentation, discounted pricing, customer account management, or production deployment. Placeholder routes expose no seeded customer or product records and perform no database mutations. The presence of these routes does not provide access control; do not treat them as protected.

## Planned functionality

1. Implement established session-based authentication and server-side staff/customer authorization.
2. Add validated CSV importing with malformed-row and duplicate reporting.
3. Add customer management and server-enforced price-level changes.
4. Add account-scoped part search, stock availability and server-side EUR pricing.
5. Add focused business-rule and database integration tests.

See [`docs/development-log.md`](docs/development-log.md) for the initial scaffolding record and pending verification.
