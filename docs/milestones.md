# Production milestones

Status values are `not started`, `in progress`, `blocked`, and `verified`. A milestone is only `verified` when its acceptance evidence is recorded in the repository.

| Milestone | Outcome | Status | Current evidence / next gate |
|---|---|---|---|
| A | Runtime baseline and architecture | In progress | Typecheck passes; API has 36 tests; both portals have initial navigation contract tests; production builds pass. Config validation, correlation IDs, structured request logs, and database readiness were added. Clean migration and Docker repeatability remain unverified in the current session because Docker is not available. |
| B | Fully interactive web portals | In progress | Advertisers can maintain profiles, manage campaigns, attach QR creatives, target managed geofences, and submit complete drafts. Administrators can execute confirmed, reason-bearing driver, creative, campaign, flagged-session, and fraud-flag decisions through a narrow validated proxy. Session verification explicitly warns that it can post earnings/spend. Fraud rules have guarded enable/weight controls, and the API now requires and audits a reason for every rule change. Backend services enforce transitions and auditing. Unsafe image/video uploads remain blocked pending Milestone F. Email verification/recovery, offers, analytics/billing/support/settings, payout/support/audit action screens, and remaining routes remain. |
| C | Driver Android application | Not started | No complete Driver app has been verified. |
| D | Passenger display hardening | Not started | Source exists; SDK 35/JDK 17 compilation, emulator testing, encrypted credentials, and resilient media behavior remain unverified. |
| E | Background processing and real-time behavior | Not started | Validation is synchronous; Redis workers, dead-letter behavior, queue telemetry, and realtime delivery are absent. |
| F | Production storage and media pipeline | Not started | Uploads are development placeholders; signing, inspection, quarantine, processing, and lifecycle behavior are absent. |
| G | Authentication and security hardening | In progress | RBAC, security headers, strict HttpOnly browser sessions, same-origin mutation protection, email verification, password reset, refresh rotation/reuse detection, account lockout, session-version revocation, and queued email events exist. Reset revokes every session. A managed email delivery adapter, distributed rate limiting, webhook verification, CSP tuning, authorization integration tests, and security automation remain. |
| H | Financial controls | In progress | Immutable ledger and idempotency foundations exist. Reservation, concurrent budget enforcement, compensating entries, reconciliation, and reconstruction tests remain. Real transactions stay disabled. |
| I | Privacy, retention, and compliance | Not started | Product limitations exist; executable retention, export/deletion, legal hold, inventory, and professional-review matrix remain. |
| J | Comprehensive testing | In progress | API unit tests pass. Portal, integration, authorization matrix, concurrency, queue, storage, Android, E2E, migration, restore, load, and security suites remain. |
| K | Observability and operations | In progress | Structured HTTP logs, correlation IDs, liveness, and DB readiness exist. Redis/storage/queue health, metrics, traces, alerts, SLOs, backup restore, and incident runbooks remain. |
| L | Staging and production deployment | In progress | API and portal containers now run as non-root with no-new-privileges, health checks, restart policies, resource limits, correct internal API routing, and a one-shot migration service. Direct service ports bind to loopback. A Caddy TLS/basic-auth staging edge and deployment runbook exist. Container execution, rollback rehearsal, host/DNS setup, and live protected staging remain blocked because Docker and hosting inputs are unavailable. |

## Current release decision

RidesAds is an MVP and is **not production ready**. It must not be publicly deployed or connected to live financial/provider credentials. The next execution order is A, B/G/J as a secure UI vertical slice, E/F, H/I/K, C/D, then L.

## Milestone exit procedure

At each milestone boundary, run lint/format checks, typechecking, tests, production builds, and the relevant integration or device tests. Record what is implemented, mocked, approval-dependent, blocked, and intentionally deferred. A passing compile is evidence of buildability, not evidence that a user workflow works.
