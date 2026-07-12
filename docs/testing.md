# Testing

Run `pnpm db:generate`, `pnpm typecheck`, `pnpm --filter @ridesads/api test`, and `pnpm build`. CI runs the same checks and Android unit tests with JDK 17 and Gradle 8.10.2.

For a local data-backed demo: start infrastructure, migrate, seed, then run `pnpm demo:simulate`. The simulator creates a moving passenger session, display heartbeat/playback evidence, a qualified impression, ledger postings, fraud scoring, and an anonymous QR scan.

Before production, add containerized PostgreSQL integration tests, provider contract tests, browser E2E tests, Android instrumentation tests on physical tablets, load tests for telemetry ingestion, migration upgrade/rollback tests, and disaster-recovery exercises.
