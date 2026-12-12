# Developer Reflection — Ballykeel Trade Portal

## What I built

I developed a full-stack trade customer portal using Next.js, TypeScript, PostgreSQL and Drizzle ORM. The application provides role-based authentication, customer account isolation, validated CSV catalogue imports, customer-specific pricing, stock availability and staff management of customer discount levels.

I also implemented import previews, transactional database updates, version-based concurrency protection and an audit trail for customer price-level changes.

I used ChatGPT to help plan the architecture, define requirements and prepare development prompts, and GitHub Copilot to assist with implementation, testing and documentation. I divided development into manageable phases, reviewing functionality and verification results before progressing.

## What the AI got wrong

One particularly significant issue was the integration-test database safety guard. The original implementation assumed that different database connection URL components identified different databases. However, equivalent localhost addresses and implicit or explicit port numbers could bypass this check.

The issue was discovered during a deliberately instructed AI-assisted code review, despite all 175 existing unit tests passing.

I approved a correction that normalised connection destinations, introduced stricter validation and isolated integration testing in a separate PostgreSQL container with dedicated credentials. Additional tests verified the safety controls and actual database behaviour.

The final recorded verification included 209 passing unit tests and 13 passing PostgreSQL integration tests, alongside successful linting, type checking, production builds and dependency audits.

This reinforced the importance of challenging AI-generated assumptions rather than relying solely on passing tests.

## What I would do with more time

I would introduce catalogue import history, recovery of completed imports, price-change thresholds and additional authentication protections. I would also expand browser-based testing, improve test coverage and complete production deployment verification.

The experience reinforced my view that AI is a valuable development tool, but responsibility for architectural decisions, correctness, security and maintainability remains with the developer.