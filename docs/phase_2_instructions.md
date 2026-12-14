# Ballykeel Trade Portal — Phase 2: Authentication and Authorisation

## 1. Project context

You are acting as an AI software development assistant, helping me implement a practical software engineering assessment for a Junior Developer position at Irish B2B software and systems company.

The application is a trade customer portal for a fictional Irish automotive parts supplier, Ballykeel Motor Factors.

Phase 1 has been completed and includes the initial application framework, PostgreSQL database, Drizzle ORM schema, seed data, placeholder pages and testing infrastructure.

The existing technology stack includes:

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

The complete assessment has a maximum development time of four hours. Keep this implementation focused, secure, maintainable and proportionate to the size of the application.

I am the responsible developer and must be able to understand, review and explain all generated code.

## 2. Objective

Implement secure authentication, session management and role-based authorisation using the existing database schema and seeded user accounts.

At the end of this phase, staff and trade customers must be able to log in, access their respective dashboards and log out.

Unauthenticated users must not be able to access protected pages or operations.

Authenticated customers must not be able to access staff functionality or another customer's account information.

Do not implement CSV importing, product search, price calculations or customer price-level management during this phase.

## 3. Review the existing implementation

Before making changes, inspect:

- `../package.json`.
- The existing Next.js version and configuration.
- The database schema.
- The database connection configuration.
- The database seed script.
- Existing password hashing implementation.
- Existing login page.
- Existing staff and trade routes.
- Environment variable configuration.
- Vitest configuration.
- Existing README and development log.

Identify any compatibility issues or missing dependencies.

Reuse existing code and database structures wherever practical.

Do not recreate the project, replace the database schema unnecessarily or overwrite working configuration.

Provide a brief implementation plan before proceeding.

## 4. Authentication library

Prefer Auth.js using its Credentials provider, provided it is compatible with the installed Next.js version and project dependencies.

Use an established authentication library rather than implementing a custom authentication or token-signing protocol.

If Auth.js is unsuitable, explain why and identify a simpler, established alternative before making significant architectural changes.

For Auth.js:

- Use the existing PostgreSQL users table to authenticate credentials.
- Use the existing password hashing library where appropriate.
- Use a supported session strategy compatible with the Credentials provider.
- Follow the configuration conventions for the installed Auth.js version.
- Do not introduce unnecessary OAuth providers.
- Do not introduce an additional authentication database schema unless genuinely required.

Do not install multiple competing authentication libraries.

## 5. User accounts and roles

Use the existing seeded user accounts and database relationships.

The application has two roles:

### STAFF

Staff users can:

- Access the staff dashboard.
- Access staff CSV upload pages.
- Access staff customer management pages.
- Eventually upload product information.
- Eventually manage customer price levels.

Staff users do not require an associated trade customer account.

### CUSTOMER

Customer users can:

- Access the trade dashboard.
- Access the product search page.
- View their own account information.
- Eventually view their own discounted product prices.

Customer users must be associated with a valid customer account.

Customers must not be able to:

- Access staff pages.
- Perform staff operations.
- Access another customer's account information.
- Change their own price level.
- Impersonate another customer.
- Modify their own role or session identity.

Use the actual seeded account names, email addresses and development passwords already defined in the project.

Do not create duplicate accounts or change existing passwords unnecessarily.

## 6. Login functionality

Complete the existing login page.

The login form must contain:

- Email address.
- Password.
- Sign-in button.
- Accessible validation messages.
- Authentication error feedback.
- Loading or submission state.

Validate submitted credentials on the server using Zod or the existing validation infrastructure.

The authentication process must:

1. Validate the submitted email and password.
2. Normalise the email address consistently with the existing database records.
3. Retrieve the matching user from PostgreSQL.
4. Verify the submitted password against the stored password hash.
5. Verify that the user has a recognised role.
6. For customer users, verify that an associated customer account exists.
7. Create a secure authenticated session.
8. Redirect the user to the appropriate dashboard.

Use the password verification function corresponding to the hashing algorithm already used by the seed script.

Never compare a submitted plaintext password directly with a stored password hash.

Use a generic authentication error message such as:

"Invalid email address or password."

Do not reveal whether a particular email address exists.

Do not log submitted passwords, password hashes, authentication secrets or session tokens.

## 7. Login redirects

Following successful authentication:

- STAFF users should be redirected to `/staff`.
- CUSTOMER users should be redirected to `/trade`.

An authenticated user visiting the login page should be redirected to their appropriate dashboard.

Unauthenticated users attempting to access a protected page should be redirected to `/login`.

If an authenticated user attempts to access a page outside their authorised role, deny access and provide an appropriate response or redirect them to their own dashboard.

Do not accept arbitrary external redirect URLs from the browser.

## 8. Session management

Configure secure session management through the selected authentication library.

Use the library's established cookie and session security mechanisms.

Requirements:

- HTTP-only session cookies.
- Secure cookies when running over HTTPS.
- Appropriate SameSite cookie settings.
- Protection against session tampering.
- Session expiry of approximately eight hours.
- Appropriate authentication secret configuration.
- Secure logout.
- Built-in CSRF protection where applicable.

The application must continue to work in a local HTTP development environment.

The authenticated session should contain only the minimum identity information required, such as:

- User ID.
- Display name.
- Role.
- Associated customer account ID, where applicable.

Do not include:

- Passwords.
- Password hashes.
- Database credentials.
- Authentication secrets.
- Other customers' information.
- Complete database user records.

Do not store the customer's current discount percentage or price level as a long-lived session claim.

Customer pricing information must be retrieved from the database when required so that staff changes to a customer's price level can take effect without requiring the customer to log out and log in again.

For sensitive operations, verify the current user, role and customer association against the database rather than relying solely on potentially stale session claims.

Do not use browser localStorage or sessionStorage to store authentication tokens.

## 9. Server-side authorisation

Implement reusable server-side authentication and authorisation helpers.

Use meaningful names such as:

- `getCurrentUser()`
- `requireAuth()`
- `requireStaff()`
- `requireCustomer()`
- `getCurrentCustomer()`

Adapt the names to the existing project conventions.

### getCurrentUser()

Retrieve the authenticated user's identity and relevant current account information.

Return a safe representation of the user without sensitive database fields.

### requireAuth()

Ensure that a valid authenticated user exists.

Reject unauthenticated access.

### requireStaff()

Ensure that the current authenticated user has the STAFF role.

Reject unauthenticated users and users with any other role.

### requireCustomer()

Ensure that the current authenticated user has the CUSTOMER role and is associated with a valid customer account.

Reject unauthenticated users, staff users and invalid customer associations.

### getCurrentCustomer()

Retrieve the customer account associated with the authenticated user.

The customer account ID must be determined server-side from the authenticated identity.

Do not accept a customer account ID supplied by the browser as the basis for determining the current customer's identity.

Keep these helpers in server-only modules.

Use appropriate TypeScript types and avoid the `any` type.

Avoid duplicating authorisation logic throughout the application.

## 10. Route protection

Protect all existing staff and trade routes.

### Public routes

- `/`
- `/login`
- Authentication endpoints required by the authentication library.
- Public static assets.

### Staff routes

- `/staff`
- `/staff/upload`
- `/staff/customers`
- Any future nested staff routes.

### Customer routes

- `/trade`
- `/trade/search`
- `/trade/account`
- Any future nested trade routes.

Use server-side route layouts, page checks or appropriate Next.js route protection mechanisms compatible with the installed framework version.

If using middleware or proxy functionality, ensure it is compatible with the selected Next.js version and authentication library.

Do not import database drivers or password hashing libraries into an incompatible runtime.

Route protection is an additional security layer, not a substitute for authorisation within server actions, route handlers and data-access functions.

Every future protected server action and API endpoint must independently verify authentication and authorisation.

Hiding navigation links or buttons is not sufficient access control.

## 11. Customer data isolation

Customer data isolation is a core security requirement of this application.

Implement the initial customer account page using the existing database data.

An authenticated customer should be able to see:

- Their business name.
- Their own account information.
- Their currently assigned price level.
- Their own discount percentage, if displayed.

Only retrieve information associated with the current authenticated customer's account.

Do not retrieve all customer records and filter them in the browser.

Do not expose another customer's business details, price level or discount.

Do not allow URL parameters, query strings, form fields or client-side state to override the authenticated customer's account identity.

Do not provide a customer selector on customer-facing pages.

Do not expose customer-specific information through shared application caches or statically generated pages.

Use explicit database field selection or safe data transfer objects to avoid exposing sensitive fields.

## 12. Dashboard and navigation updates

Update the existing application layout and placeholder pages to reflect authentication state.

### Unauthenticated navigation

Display:

- Home.
- Sign in.

### Staff navigation

Display:

- Dashboard.
- Upload Parts.
- Manage Customers.
- Signed-in user name.
- Sign out.

### Customer navigation

Display:

- Dashboard.
- Search Parts.
- My Account.
- Signed-in user name or business name.
- Sign out.

Do not display staff navigation links to customers.

Do not display customer account navigation to staff.

### Staff dashboard

Display a simple welcome message identifying the signed-in staff user.

Provide navigation cards or links to:

- Upload Parts.
- Manage Customers.

Keep these features as placeholders until their respective development phases.

### Customer dashboard

Display a simple welcome message identifying the customer's business.

Provide navigation cards or links to:

- Search Parts.
- My Account.

The account information must come from the authenticated customer's database record.

Keep product search functionality as a placeholder.

Maintain the existing visual design, branding, responsive layout and accessibility conventions.

## 13. Logout functionality

Implement secure logout using the authentication library.

Logout must:

- Terminate or invalidate the current browser session according to the selected session strategy.
- Remove the relevant session cookie.
- Redirect the user to the login page or public landing page.
- Prevent subsequent access to protected pages without authentication.

Use the authentication library's supported sign-out mechanism.

Do not implement logout as an unprotected state-changing GET request.

## 14. Environment configuration

Update `.env.example` with any additional authentication configuration variables required by the installed authentication library.

Use the variable names appropriate to the selected library version.

Provide instructions for generating a cryptographically secure authentication secret.

Do not commit real authentication secrets.

Do not overwrite existing database credentials or local environment configuration.

Do not print secrets in the implementation summary or development log.

Ensure authentication secrets remain server-side and are not exposed through `NEXT_PUBLIC_` variables.

## 15. Security requirements

Apply the following security principles throughout the implementation:

- Deny access by default.
- Enforce least privilege.
- Validate credentials on the server.
- Verify password hashes securely.
- Use parameterised database queries.
- Derive identity from authenticated sessions.
- Perform authorisation checks on the server.
- Avoid exposing sensitive database fields.
- Prevent customer account impersonation.
- Prevent privilege escalation.
- Prevent insecure direct object references.
- Prevent customer-specific information from entering shared caches.
- Use safe error messages.
- Preserve the authentication library's built-in security protections.
- Do not implement insecure fallback authentication.

Where production hardening features are outside the assessment scope, document them honestly.

These may include:

- Login rate limiting.
- Account lockout policies.
- Multi-factor authentication.
- Password recovery.
- Session revocation across multiple devices.
- Authentication audit logging.

Do not claim these features have been implemented unless they actually have been.

## 16. Automated tests

Extend the existing Vitest infrastructure with meaningful authentication and authorisation tests.

Prioritise the following scenarios.

### Authentication tests

- Valid staff credentials are accepted.
- Valid customer credentials are accepted.
- Incorrect password is rejected.
- Unknown email address is rejected.
- Missing credentials are rejected.
- Invalid email format is rejected.
- Invalid or unrecognised user role is rejected.
- Customer without a valid associated account is rejected.
- Password hashes are not included in returned user objects.

### Authorisation tests

- Unauthenticated users cannot perform protected operations.
- Staff users can perform staff operations.
- Customer users cannot perform staff operations.
- Customer users can access their own account.
- Customer users cannot access another customer's account.
- Browser-supplied customer IDs cannot override authenticated identity.
- Browser-supplied roles cannot grant elevated privileges.
- Invalid customer associations are rejected.

### Testing approach

Keep business logic and authorisation checks sufficiently independent of the UI to allow meaningful testing.

Use mocks where appropriate for focused unit tests, but do not mock away the actual security behaviour being tested.

Where practical, add integration tests against a dedicated PostgreSQL test database.

Never run destructive integration tests against the development or production database.

Do not introduce a complex testing framework solely for this phase.

Do not generate tests that simply reproduce the implementation logic or always pass regardless of behaviour.

Do not claim that unit tests prove browser-level route protection unless that behaviour has actually been tested.

Document any security scenarios requiring manual verification or future integration tests.

## 17. Documentation

Update `../README.md` to include:

- Authentication architecture.
- Authentication library used.
- Required environment variables.
- Development-only test login credentials.
- Staff and customer roles.
- Protected routes.
- Session management approach.
- Customer account isolation approach.
- Authentication and authorisation test instructions.
- Known security limitations.
- Current implementation status.

Update `development-log.md` with the Phase 2 implementation.

Record:

- Significant implementation decisions.
- Dependencies added.
- Files changed.
- Actual problems encountered.
- Actual corrective actions.
- Tests executed and their results.
- Outstanding issues.
- Security limitations.

Do not invent AI mistakes, developer review activities or test results.

## 18. Development constraints

- Preserve the existing working project.
- Do not recreate the database.
- Do not delete the persistent PostgreSQL volume.
- Do not change the database password.
- Do not modify seed data unnecessarily.
- Avoid unnecessary database migrations.
- Do not introduce additional application frameworks.
- Do not introduce unnecessary dependencies.
- Keep the implementation simple and readable.
- Use TypeScript strict mode.
- Avoid the `any` type.
- Do not suppress compiler, linting or testing errors.
- Do not implement features belonging to later development phases.
- Do not create Git commits or push changes automatically.

If a schema change is genuinely necessary, explain the reason and use a non-destructive Drizzle migration.

## 19. Verification

After implementing authentication and authorisation, run the following commands where the environment permits:

```bash
pnpm lint
pnpm typecheck
pnpm test
pnpm build
```

Verify that the existing PostgreSQL database and seed accounts remain usable.

If authentication cannot be tested because the database or environment is unavailable, state that clearly.

Do not claim successful verification of functionality that has not been exercised.

## 20. Completion summary

At the end of this phase, provide a concise summary containing:

1. Authentication library and approach selected.
2. Dependencies added and their purpose.
3. Files created or modified.
4. Significant architectural decisions.
5. How passwords are verified.
6. How authenticated sessions are managed.
7. How staff routes are protected.
8. How customer routes are protected.
9. How customer account isolation is enforced.
10. Environment configuration changes required.
11. Actual lint, type-check, build and test results.
12. Manual verification steps.
13. Known security limitations and outstanding issues.

Stop after completing authentication and authorisation.

Do not proceed to CSV importing, product search, price calculation or customer price-level management until explicitly instructed.