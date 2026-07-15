# Production readiness review

Reviewed for a private MVP deployment on 2026-07-14. This document distinguishes code readiness from external launch gates.

## Critical

No known critical deployment blockers remain. Real money movement must stay disabled (`REAL_TRANSACTIONS_ENABLED=false`, mock/manual providers) until provider integrations and reconciliation have been independently reviewed.

## High

- Provider integrations for Uber, Stripe payments/Connect, ACH, Google ads, and mobile push are disabled or mock/manual implementations. Do not present them as live functionality.
- Private uploads now remain quarantined until file-signature and external malware inspection succeeds. Images are normalized into display/thumbnail derivatives and videos use a fail-closed external processor. The scanner and processor endpoints are mandatory external launch dependencies.
- Financial preparation, durable refund reservations linked to original payments, unpaid-earning reversals, payout claims, reconciliation, advisory locks, and parameter-bound idempotency checks exist. Unit tests cover over-refund prevention and concurrent claim ownership. Real providers and adversarial managed-PostgreSQL concurrency/load exercises remain launch gates; keep real transactions disabled meanwhile.
- Account export/deletion, versioned consent, legal holds, anonymization, raw-telemetry retention, and a daily retention job exist. Counsel must still approve policy versions, retention durations, hold procedures, and jurisdiction-specific disclosures.
- Android applications now have staging/production variants, R8 release shrinking, optional secret-based signing, notification permission/channel/sync/tap handling, and CI production-release builds. They were not compiled on this workstation because JDK 17/SDK 35 are unavailable; CI must pass and signed-device testing remains required before distribution.

## Medium

- BullMQ has bounded exponential retries, retained failures, queue health, and administrator-only failed-job replay endpoints. Configure queue-depth/failure alerts before public launch; replay safety still depends on idempotent handlers.
- Structured request/worker logs and protected Prometheus metrics exist. A hosted metrics/error/tracing vendor, dashboards, and paging destinations remain manual operational configuration; see `docs/observability.md`.
- Redis-backed rate limits now protect authentication, upload signing, telemetry, and general API traffic. Tune thresholds from production evidence and add provider-specific webhook buckets when those endpoints are enabled.
- Add strict webhook signature verification and replay windows when external providers are enabled.
- Both portals ship CSP, HSTS, referrer, permissions, MIME-sniffing, and frame-ancestor protections. Replace `script-src 'unsafe-inline'` with nonces after final Next.js hosting validation.
- Production-server browser smoke tests now validate both login surfaces and their security headers in Chromium. Full authorization-matrix, load, backup/restore, migration rollback, and managed-PostgreSQL exercises remain operational acceptance work.
- High-volume financial, audit, device, and advertiser operator lists use cursor pagination with server-side filtering/sorting. Some user-scoped and review queues remain bounded collections; convert those if production cardinality or query plans justify it.

## Low

- Demo seed/simulation and mock provider code remain intentionally isolated behind explicit commands/configuration. Never enable them in production.
- Demo controllers are excluded from the runtime application entirely, and seed/simulation commands refuse to run when `NODE_ENV=production`.
- Localhost fallbacks support development; production environment validation and Blueprint values prevent their use for managed dependencies.
- The smallest Render plans are suitable for a private MVP but may cold-start or saturate quickly. Upgrade based on CPU, memory, connections, queue latency, and database storage—not forecasts.

## Implemented deployment safeguards

- Managed secrets and internal service discovery; private database and Key Value ingress.
- PostGIS migration through an API pre-deploy command, without automatic seeding.
- Root liveness/readiness/health endpoints and graceful termination.
- Private signed object access with server-side encryption options.
- Transactional verification/reset email adapter without logging tokens.
- Password-hashed, audited first-admin CLI with session revocation.
- Queue retries, retained failures, bounded concurrency, structured logging, and health counts.
- Administrator-only queue failure inspection/replay and token-protected Prometheus metrics.
- Scheduled privacy retention, account export/deletion, legal holds, versioned consent, and audited anonymization.
- Serialized payout preparation, single-claim approval, durable refund reservation, compensating earning reversals, and provider reconciliation.
- CI-run Chromium smoke tests for both production-built portals, including CSP/HSTS and framework-header checks.
- CI applies all migrations to an ephemeral PostgreSQL 15/PostGIS service, verifies required tables and migration state, exercises `pg_dump`/`pg_restore` into a second database, re-verifies the restore, connects Redis, boots the compiled API, and checks `/ready`.
- A bounded, hostname-confirmed load-smoke command measures request rate, error rate, and p50/p95/p99 latency without permitting accidental execution.
- CodeQL, secret scanning, high-severity dependency review, and weekly npm/Gradle/GitHub Actions/Docker dependency updates are configured in GitHub.
- Redis-backed abuse limits, explicit request-size limits, proxy-aware client identity hashing, and fail-closed limiter behavior.
- Swagger is available for local development but omitted from production startup.
- CI validates the exact compiled API/worker artifact paths used by Render and Docker, preventing entrypoint drift.
- API-backed advertiser/admin product screens, downloadable CSV reports, signed browser media uploads, and signed administrator review links.
- Audited admin UI for partial/full refunds and earning reversals, plus a visible payout reconciliation action and result summary.
- Private signed support-attachment uploads in both portals, with metadata verification, quarantine, inspection, and visible scan state.
- Current-version consent acceptance, account session revocation, global session invalidation, and administrator display-credential revocation controls.
- Cursor-paginated operator reports with search, status filters, sorting, empty states, retry controls, offline banners, live regions, labels, and keyboard focus indicators.
