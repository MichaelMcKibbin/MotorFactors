# Developer Reflection — Ballykeel Trade Portal

## What I built

I developed a full-stack trade customer portal using Next.js, TypeScript, PostgreSQL and Drizzle ORM. The application provides role-based authentication, customer account isolation, validated CSV catalogue imports, customer-specific pricing, stock availability and staff management of customer discount levels.

I also implemented import previews, transactional database updates, version-based concurrency protection and an audit trail for customer price-level changes.

I used ChatGPT to help plan the architecture, define requirements and prepare development prompts, and GitHub Copilot to assist with implementation, testing and documentation. I divided development into manageable phases, reviewing functionality and verification results before progressing.

## What the AI got wrong

One particularly significant issue was the integration-test database safety guard ([M013 in mistakes and lessons learned](mistakes.md#m013--integration-safety-guard-compared-url-strings-not-equivalent-destinations)). The original implementation assumed that different database connection URL components identified different databases. However, equivalent localhost addresses and implicit or explicit port numbers could bypass this check.

The issue was discovered during a deliberately instructed AI-assisted code review, despite all 175 existing unit tests passing.

I approved a correction that normalised connection destinations, introduced stricter validation and isolated integration testing in a separate PostgreSQL container with dedicated credentials. Additional tests verified the safety controls and actual database behaviour.

The final recorded verification included 209 passing unit tests and 13 passing PostgreSQL integration tests, alongside successful linting, type checking, production builds and dependency audits.

This reinforced the importance of challenging AI-generated assumptions rather than relying solely on passing tests.

## What I would do with more time

From a technical perspective, I would introduce catalogue import history, recovery of completed imports, price-change thresholds, additional authentication protections and operational monitoring. I would enhance session management with configurable inactivity timeouts, absolute lifetimes, role-specific policies, server-side revocation and reauthentication for sensitive operations, particularly on shared workstations. I would also expand browser-based testing, improve automated test coverage and complete production deployment verification.

From a commercial perspective, I see considerable potential to evolve the application into a comprehensive B2B trade portal. Future functionality could include:

- Customer self-service account management, including password recovery and profile updates.
- Customer-facing ordering and staff-facing order management interfaces.
- Customer-specific order history and invoice downloads.
- Customer-specific stock allocations and order limits.
- Customised product catalogues, pricing tiers and individually negotiated discounts.
- Integration with existing accounting, inventory and business management systems.

I would prioritise these enhancements in consultation with the client, taking into account business requirements, commercial value, implementation complexity and security implications.

The experience reinforced my view that AI is a valuable development tool, but responsibility for architectural decisions, correctness, security and maintainability remains with the developer.

| Feature	| Business benefit |
|---|---|
| Customer self-service account management, including password recovery and profile updates | Reduces administrative workload |
| Customer-facing ordering portal | Enables garages to place orders directly |
| Staff-facing order management and fulfilment interface | Streamlines order processing |
| Customer-specific order history and invoice downloads | Reduces customer support enquiries |
| Customer-specific product catalogues and negotiated pricing | Supports more flexible commercial arrangements |
| Customer-specific stock allocations and order limits | Supports inventory management and priority customers |
| Custom pricing tiers and individual product discounts | Provides greater pricing flexibility |
| Integration with existing accounting and inventory management systems | Reduces duplicate data entry |
| Automated order confirmations and stock availability notifications | Improves customer communication |
| Sales reporting and management dashboards | Supports commercial decision-making |