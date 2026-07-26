# Testing

Run `pnpm lint`, `pnpm typecheck`, `pnpm test`, `pnpm build`, and `pnpm test:e2e`.

`pnpm test` runs unit tests in all workspaces. The PostgreSQL taxonomy integration suite is skipped when `DATABASE_URL` is absent and runs after the local database has been migrated. It covers scoped route slugs, restrictive foreign keys, non-numeric body codes, invalid production years, idempotent seed behavior, archived record lookup, and unknown-route behavior.

`pnpm test:e2e` starts the Next.js app and checks the seeded Land Cruiser 100 route, breadcrumb, unknown-route 404, and that a fitment filter cannot become a nested route. Run `pnpm db:migrate` and `pnpm db:seed` first; Playwright must have a local Chromium browser installed.
