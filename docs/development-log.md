# Development log

## Initial application scaffolding

### Significant AI prompts

- Requested an initial, reviewable framework for the Ballykeel Motor Factors trade portal, with the full requirements recorded in `ballykeel_initial_prompt.md`.

### AI-generated changes

- Added the Next.js App Router application, responsive layout, public landing page, login placeholder and staff/trade placeholder routes.
- Added PostgreSQL/Drizzle schema, migration configuration, repeatable development seed, sample CSV, environment template and Docker Compose configuration.
- Added unit and guarded integration-test configurations, package scripts, Git exclusions and setup documentation.

### Developer review and validation

- Automated checks run in the available environment: `corepack pnpm lint`, `corepack pnpm typecheck`, `corepack pnpm test` (one smoke test passed), and `corepack pnpm build` all passed.
- `docker compose config --quiet` passed with a temporary local validation password, and `corepack pnpm db:generate` generated the initial migration without connecting to a database.
- The integration database guard accepted a local `_test` URL and rejected a non-local database URL as expected.
- After Docker became available, PostgreSQL 16 started healthy, `pnpm db:migrate` applied the generated migration, and `pnpm db:seed` completed twice. Database verification showed exactly four users, three customers and five parts; all stored password hashes had a bcrypt prefix.
- The available runtime is Node.js 24.13.0, while this project targets Node.js 22.x. Commands emitted the expected engine warning; the Node.js 22 runtime itself was not available for verification.
- No independent developer review has been performed as part of this scaffolding task.

### Problems encountered

- Node.js 22 is not installed in the current environment.
- The seed initially used top-level await, which `tsx` compiled as CommonJS with the current TypeScript configuration.

### Corrective actions

- Replaced the seed's top-level await with an explicitly handled promise; the seed then completed successfully and remained repeatable.
- Kept the Node.js 22 requirement in `package.json` and proceeded with non-destructive checks under Node.js 24.13.0; runtime compatibility still needs confirmation on Node.js 22.

### Architectural decisions

- Kept a single Next.js application and used its App Router instead of introducing a separate backend service.
- Stored prices as integer cents and constrained user-role/customer-account consistency in PostgreSQL.
- Kept placeholder pages data-free and made login submission unavailable until authentication is implemented.
- Isolated integration tests behind a separate test configuration that requires a test database URL ending in `_test`.

### Outstanding tasks

- Verify on the required Node.js 22 runtime.
- Implement authentication, authorization and the later assessment functionality in separate phases.
