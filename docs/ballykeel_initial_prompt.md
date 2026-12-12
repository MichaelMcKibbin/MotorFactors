# Ballykeel Trade Portal — Initial Project Scaffolding

## 1. Project context

You are acting as an AI software development assistant, helping me implement a practical software engineering assessment for a Junior Developer position at Web Digital Innovations (WDI), an Irish B2B software and systems company.

The application is for a fictional Irish motor factors business called Ballykeel Motor Factors, which supplies automotive parts to approximately 150 trade customers, including garages, mechanics and body shops.

The business requires a simple web-based trade portal through which staff can upload product information and manage customer price levels, while authenticated trade customers can search for parts, view their individual discounted prices and check stock availability.

The complete assessment has a maximum development time of four hours. Consequently, simplicity, correctness, security, maintainability and testability must take priority over architectural complexity or additional features.

I am the responsible developer. All AI-generated code must be understandable, reviewable and suitable for explanation during a technical interview.

## 2. Objective of this initial development phase

Establish the initial application framework and development environment.

Do not implement the complete application at this stage. Subsequent functionality will be implemented incrementally using separate prompts.

The initial framework should include:

- Next.js application scaffolding.
- Responsive application layout.
- Navigation and placeholder pages.
- PostgreSQL development database.
- Drizzle ORM configuration and database schema.
- Environment variable configuration.
- Database seed script.
- Testing infrastructure.
- Initial documentation.
- Appropriate Git exclusions.

## 3. Technology stack

Use the following technologies:

- Node.js 22.
- Next.js with App Router.
- React.
- TypeScript with strict mode enabled.
- Tailwind CSS.
- PostgreSQL 16.
- Drizzle ORM and Drizzle Kit.
- Zod for schema and input validation.
- Papa Parse for subsequent CSV processing.
- Vitest for automated testing.
- pnpm as the package manager.
- Docker Compose for the local PostgreSQL database.
- ESLint for static code analysis.

Use stable, mutually compatible package versions that support Node.js 22. Avoid experimental dependencies and unnecessary third-party packages.

Use a single application repository rather than a monorepo.

Use the Next.js server-side capabilities for backend functionality rather than introducing a separate Express server.

For subsequent authentication implementation, favour an established authentication or session-management library compatible with the selected Next.js version. Do not invent a custom authentication protocol.

## 4. Overall functional requirements

The completed application will eventually support the following functionality.

### Staff functionality

- Secure staff login.
- Staff dashboard.
- Upload a CSV file containing automotive parts.
- Validate imported data.
- Handle malformed rows without crashing.
- Report invalid and duplicate records.
- View trade customer accounts.
- Change a customer's assigned price level.

### Trade customer functionality

- Secure customer login.
- View only their own account information.
- Search for automotive parts by part number or description.
- View their own discounted price.
- View whether a part is in stock.
- Log out securely.

### Price levels

- Bronze: 10% discount from list price.
- Silver: 15% discount from list price.
- Gold: 20% discount from list price.

All prices are in EUR and exclude VAT.

These requirements provide architectural context. Do not implement all of this functionality during the initial scaffolding phase.

## 5. Architecture and project structure

Use a straightforward, modular architecture with clear separation between:

- Presentation and UI components.
- Server-side application logic.
- Authentication and authorisation.
- Business rules.
- Data validation.
- Database access.
- Automated tests.

Use a structure broadly similar to:

```text
ballykeel-trade-portal/
├── src/
│   ├── app/
│   │   ├── login/
│   │   ├── staff/
│   │   │   ├── upload/
│   │   │   └── customers/
│   │   ├── trade/
│   │   │   ├── search/
│   │   │   └── account/
│   │   ├── layout.tsx
│   │   ├── page.tsx
│   │   └── globals.css
│   ├── components/
│   │   ├── layout/
│   │   └── ui/
│   ├── db/
│   │   ├── index.ts
│   │   ├── schema.ts
│   │   └── seed.ts
│   ├── lib/
│   │   ├── auth/
│   │   ├── pricing/
│   │   ├── validation/
│   │   └── csv/
│   └── services/
├── tests/
│   ├── unit/
│   └── integration/
├── drizzle/
├── sample-data/
│   └── parts.csv
├── docs/
├── public/
├── .env.example
├── .gitignore
├── compose.yaml
├── drizzle.config.ts
├── vitest.config.ts
├── package.json
└── README.md
```

Adjust this structure where necessary to follow established Next.js conventions.

Do not create unnecessary empty files, excessive abstraction layers, generic repository frameworks or enterprise design patterns that are inappropriate for an application of this size.

## 6. Database design

Configure PostgreSQL 16 and Drizzle ORM.

Create a minimal relational database schema containing the following entities.

### Users

- Unique user ID.
- Display name.
- Email address, unique.
- Password hash.
- Role: STAFF or CUSTOMER.
- Optional associated customer account ID.
- Created timestamp.
- Updated timestamp.

Staff users must not require a customer account. Customer users must be associated with a valid customer account.

### Customers

- Unique customer ID.
- Business name.
- Price level: BRONZE, SILVER or GOLD.
- Created timestamp.
- Updated timestamp.

### Parts

- Unique part ID.
- Part number, unique and indexed.
- Description.
- List price in integer cents.
- Stock quantity as a non-negative integer.
- Created timestamp.
- Updated timestamp.

### Database requirements

- Use appropriate primary keys and foreign keys.
- Use database constraints where appropriate.
- Prevent negative prices and stock quantities.
- Prevent duplicate part numbers.
- Use enums or appropriate constraints for roles and price levels.
- Enforce the relationship between customer users and customer accounts where practical.
- Store monetary amounts as integer cents to avoid floating-point currency errors.
- Generate an initial Drizzle migration.
- Do not use destructive database synchronisation commands as part of normal application startup.

Price levels and their discount percentages can be represented as fixed business rules in TypeScript rather than introducing an additional database table.

Do not introduce multi-tenancy infrastructure. This assessment concerns a single motor factors business with multiple trade customer accounts.

## 7. Database seed data

Create a repeatable database seed script.

Provide the following fictional test accounts:

| Name | Email | Role | Price level |
|---|---|---|---|
| Ballykeel Staff | staff@ballykeel.example | STAFF | N/A |
| Oakwood Garage | oakwood@example.com | CUSTOMER | BRONZE |
| Riverside Motors | riverside@example.com | CUSTOMER | SILVER |
| Munster Auto Repairs | munster@example.com | CUSTOMER | GOLD |

Use clearly identified development-only test passwords.

Passwords must be securely hashed before being stored in the database, using an established password hashing library.

Do not store plaintext passwords in database records.

Make the seed script safe to execute more than once without creating duplicate records.

Seed the following valid product records:

| Part number | Description | List price (EUR) | Stock |
|---|---|---:|---:|
| BRK-1042 | Front brake pads Ford Focus 2015-2018 | 48.50 | 22 |
| FLT-0310 | Oil filter VW 1.6 TDI | 9.95 | 140 |
| BAT-0075 | 075 car battery 12V 60Ah | 112.00 | 6 |
| WPR-2400 | Wiper blade 24 inch | 14.20 | 0 |
| CLT-5531 | Clutch kit Toyota Corolla 2009-2013 | 265.00 | 3 |

Convert prices to integer cents when inserting them into the database.

## 8. Sample CSV file

Create `../sample-data/parts.csv` containing the exact assessment sample:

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

Do not correct or remove these records.

The CSV import and duplicate-handling policies will be implemented in a subsequent development phase.

## 9. User interface and visual design

Create a professional, clean and responsive interface appropriate for an Irish automotive trade supplier.

Use:

- Dark navy or charcoal for the header and navigation.
- A restrained blue accent colour.
- Light neutral content backgrounds.
- Clear typography.
- Accessible form controls.
- Consistent spacing.
- Responsive layouts.
- Simple cards and tables.
- Appropriate semantic HTML.

Avoid unnecessary animations, gradients, large decorative images or complex dashboard components.

### Application branding

Application name: Ballykeel Motor Factors

Subtitle: Trade Customer Portal

Use text-based branding initially. Do not use external logos or copyrighted imagery.

### Public landing page

Include:

- Application name.
- A brief introduction to the trade portal.
- A login button.
- A simple header and footer.

Suggested introduction:

"Welcome to the Ballykeel Motor Factors Trade Portal. Trade customers can check automotive parts availability and view their account-specific pricing."

### Login page

Create a placeholder login form containing:

- Email address.
- Password.
- Sign-in button.
- Area for validation and authentication feedback.

Do not simulate successful authentication or implement insecure temporary login behaviour.

Clearly indicate that authentication is not yet implemented.

### Staff dashboard

Create placeholder page layouts for:

- Staff dashboard.
- CSV product upload.
- Customer management.

### Trade customer dashboard

Create placeholder page layouts for:

- Trade customer dashboard.
- Part search.
- Account information.

Until authentication and authorisation are implemented, placeholder pages must not expose actual customer or product data or allow database mutations.

## 10. Security requirements

Security is a core assessment requirement.

Design the framework to support the following principles:

- Authentication and authorisation are separate responsibilities.
- Staff-only operations must be protected on the server.
- Customer account identity must be derived from an authenticated session.
- A customer must never be able to select another customer's identity or price level through browser-supplied parameters.
- Discounted prices must be calculated server-side.
- Customer-specific data must not be included in shared caches.
- Database credentials and authentication secrets must not be exposed to client-side JavaScript.
- Passwords must be securely hashed.
- User input must be validated on the server.
- Database queries must be parameterised through Drizzle ORM.
- Sensitive information must not be written to logs.
- Secrets must not be committed to Git.
- Development-only credentials must be clearly documented.

Do not claim that authentication, authorisation or customer isolation is complete until those features have been implemented and tested.

## 11. Environment configuration

Create a Docker Compose configuration for PostgreSQL 16.

Include:

- A named persistent database volume.
- Environment-based database credentials.
- A database health check.
- A configurable host port, bound to localhost for local development.
- No unnecessary additional containers.

The Next.js application will initially run directly on the development machine.

Create an `.env.example` file documenting the required configuration variables, including:

```dotenv
DATABASE_URL=postgresql://ballykeel:CHANGE_ME@localhost:5432/ballykeel
POSTGRES_USER=ballykeel
POSTGRES_PASSWORD=CHANGE_ME
POSTGRES_DB=ballykeel
POSTGRES_PORT=5432
```

Ensure the database URL matches the configured database credentials and port.

Document any additional variables required by the selected authentication approach when authentication is implemented.

Do not commit actual secrets.

## 12. Automated testing infrastructure

Configure Vitest for TypeScript unit testing and subsequent integration testing.

Ensure that:

- TypeScript path aliases resolve correctly.
- Tests can run without starting the Next.js development server.
- Unit tests do not require a database connection.
- Future database integration tests use a separate test database.
- Integration tests cannot accidentally modify development or production data.
- Tests can run in non-interactive mode for CI.

Create a minimal smoke test to confirm that the test infrastructure works.

Do not generate large quantities of placeholder tests or tests that merely assert implementation details.

The substantive tests will be added alongside the business functionality.

## 13. Package scripts

Provide appropriate pnpm scripts for:

- `pnpm dev` — start the development server.
- `pnpm build` — create a production build.
- `pnpm start` — start the production application.
- `pnpm lint` — run ESLint.
- `pnpm typecheck` — run TypeScript type checking.
- `pnpm test` — run automated tests once.
- `pnpm test:watch` — run tests in watch mode.
- `pnpm db:generate` — generate Drizzle migrations.
- `pnpm db:migrate` — apply database migrations.
- `pnpm db:seed` — seed the development database.
- `pnpm db:studio` — open Drizzle Studio.

Ensure that all scripts use commands compatible with the installed package versions.

## 14. Git and version control

Create an appropriate `../.gitignore` covering:

- node_modules.
- Next.js build output.
- Test coverage output.
- Local environment files.
- IDE-specific settings, including `.idea`.
- Temporary files.
- Logs.
- Local database dumps.
- Operating system metadata.

Ensure that `.env.example`, migration files and `../pnpm-lock.yaml` are included in version control.

Do not initialise a remote repository, push code or create Git commits automatically.

I will review and commit the changes myself.

## 15. Documentation

Create an initial `../README.md` containing:

- Project overview.
- Assessment context.
- Technology stack.
- Prerequisites.
- Installation instructions.
- Environment variable configuration.
- Docker Compose database startup instructions.
- Database migration and seed instructions.
- Application startup instructions.
- Test execution instructions.
- Project structure.
- Current implementation status.
- Known limitations.
- Planned functionality.

Clearly distinguish implemented features from planned features.

Create `development-log.md` with an initial entry describing the scaffolding phase.

Include sections for:

- Significant AI prompts.
- AI-generated changes.
- Developer review and validation.
- Problems encountered.
- Corrective actions.
- Architectural decisions.
- Outstanding tasks.

Do not invent problems, test results or developer review activities that have not occurred.

## 16. Development constraints

Follow these principles throughout:

- Keep the implementation simple and maintainable.
- Prefer readable, explicit code over clever solutions.
- Use meaningful variable and function names.
- Avoid the TypeScript `any` type.
- Use asynchronous database operations appropriately.
- Keep server-only modules separate from client components.
- Avoid unnecessary dependencies.
- Add concise comments where the reasoning is not obvious.
- Do not introduce features outside the assessment scope.
- Do not silently modify unrelated files.
- Explain significant architectural decisions.
- Do not suppress compiler, linting or testing errors merely to achieve a successful build.
- Do not claim that a command or test has succeeded unless it has actually been executed successfully.

## 17. Verification and deliverables

Before making changes, briefly outline your implementation plan and identify any assumptions.

After scaffolding, where the environment permits:

1. Install the required dependencies.
2. Check the TypeScript configuration.
3. Run ESLint.
4. Run TypeScript type checking.
5. Run the initial Vitest smoke test.
6. Verify that the application builds.
7. Verify the Docker Compose configuration.
8. Verify database migrations and seeding if Docker is available.

Do not overwrite existing files or configuration without reviewing them first.

At the end of this phase, provide a concise summary containing:

- Files created or modified.
- Dependencies added and their purpose.
- Architectural decisions and assumptions.
- Commands executed.
- Actual build, lint and test results.
- Any errors or unresolved issues.
- Security limitations of the current framework.
- Instructions for running the application.
- Recommended next development phase.

Stop after completing the initial framework. Do not proceed to implementing authentication, CSV importing, price calculation, customer management or part search until explicitly instructed.
