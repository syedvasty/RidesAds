# Production-readiness gap analysis

Assessment date: 2026-07-11. Scope: the local RidesAds monorepo. This is an evidence-based baseline, not a launch approval.

> Update, 2026-07-12: the static-portal, synchronous-session, placeholder-upload, missing-worker, and missing-root-Android-build findings below have been materially addressed. The document is retained as historical baseline evidence; use `docs/production-readiness.md` for the current release view.

## Executive assessment

The backend MVP has meaningful domain coverage and a repeatable demo design, but the system is not staging-ready or production-ready. The largest launch blockers are static web shells, an incomplete Driver app, unverified Android builds, synchronous processing, placeholder storage, incomplete browser/session security, limited integration/concurrency testing, and missing operational controls. External providers and real transactions must remain disabled.

## Verified baseline

- Root TypeScript typecheck passed for API and both web portals.
- The current full unit suite passes 55 tests across 21 files: 39 API, nine advertiser portal, and seven admin portal tests. Root typechecking and all three production builds also pass.
- NestJS API and both Next.js portals produced optimized production builds.
- API startup now validates the database URL, independent JWT secrets, minimum secret length, and dangerous real-transaction configuration.
- HTTP responses receive correlation IDs and completion events are emitted as structured JSON.
- Liveness is process-only; readiness performs a database query and returns 503 when it fails.
- The former empty portal test jobs now contain initial navigation contract tests and pass. Component and browser coverage remains a critical gap.
- Only port 4000 was listening during this assessment. Docker, PostgreSQL, Redis, MinIO, Mailpit, and both portal dev servers were not available, so clean migration/seed/demo verification could not be repeated in this session.
- A new local Git repository now exists on `main`, restoring change tracking capability. It still has no baseline commit or configured remote, so remote backup and release rollback are not yet available.

## Critical gaps

| Area | Evidence | Risk | Required closure |
|---|---|---|---|
| User workflows | Portals contain a single static page each | No real advertiser/admin workflow can be exercised | Secure server-managed session, API-backed screens, form validation, states, accessibility, and E2E coverage |
| Driver experience | Complete Driver Android app not verified | Core supply-side workflow is absent | Build native app and exercise onboarding through earnings/support |
| Runtime repeatability | Docker dependencies unavailable in this session | Migration and demo guarantees are not current | Start Docker, migrate an empty disposable DB, run seed/reset twice, simulate twice, and record results |
| Async reliability | Validation and downstream work are synchronous | Request latency, retries, and replay safety are unsuitable for scale | BullMQ worker, idempotent jobs, retry/backoff, dead-letter handling, shutdown, health, replay tests |
| Media security | API returns mock direct object URLs | Unauthorized upload/access and unsafe media exposure | Signed private operations, signature/MIME inspection, quarantine, malware hook, derivatives, lifecycle rules |
| Authentication | JWT foundation without completed browser session controls | Token theft, CSRF, brute force, and session abuse | HttpOnly session design, CSRF, refresh rotation/reuse detection, lockout, revocation, distributed throttling |
| Financial integrity | Ledger foundations without full concurrency/reconstruction proof | Overspend, duplicate posting, reconciliation failure | Reservation and locking design, compensating entries, concurrent tests, reconstruction and reconciliation reports |
| Operations | No metrics/traces/alerts or exercised recovery | Failures may be invisible and recovery unproven | Prometheus metrics, OpenTelemetry, alert guidance, SLOs, backup/restore and rollback exercises |
| Privacy/compliance | No executable lifecycle controls | Excess retention and incomplete subject rights | Inventory, configurable retention, holds, export/anonymization, consent versioning, professional review |
| Deployment | Container foundations only | Unsafe or unrecoverable release | Hardened images, worker/migration jobs, secret injection, TLS/proxy, resource/scaling plan, protected staging |

## Trust boundaries and sensitive flows

1. Browser and Android clients are untrusted. All role and resource authorization must be enforced by the API, never navigation visibility alone.
2. Display tablets receive only approved campaign media and device-scoped configuration. They must never access driver documents, advertiser private data, passenger identity, or broad API tokens.
3. Driver documents, support attachments, and original creative media cross into private object storage and remain quarantined until validated.
4. GPS, heartbeat, and playback telemetry are fraud-sensitive and privacy-sensitive inputs. They are not proof of passenger identity or unique reach.
5. Financial provider callbacks and approval actions cross a high-risk boundary and require signatures, idempotency, reason capture, audit logs, and reconciliation.
6. Third-party rideshare/ad/payment providers are approval-dependent. Disabled adapters are the safe production default until contracts, documented APIs, credentials, and policy review exist.

## Target topology

```mermaid
flowchart LR
  Browser["Advertiser/Admin browsers"] --> Edge["TLS edge + WAF"]
  Driver["Driver Android"] --> Edge
  Display["Passenger display"] --> Edge
  Edge --> Web["Next.js portals"]
  Edge --> API["NestJS API"]
  Web --> API
  API --> DB[("Managed PostgreSQL + PostGIS")]
  API --> Redis[("Managed Redis")]
  API --> Storage[("Private object storage")]
  Redis --> Worker["BullMQ workers"]
  Worker --> DB
  Worker --> Storage
  API --> Telemetry["Logs, metrics, traces, errors"]
  Worker --> Telemetry
  API -. "disabled until approved" .-> Providers["Uber / payments / email / ad providers"]
```

## Immediate execution order

1. Restore Docker availability and complete the disposable-database migration/seed/simulation evidence.
2. Expand the initial portal contract tests into component, accessibility, API integration, and browser E2E coverage.
3. Implement an advertiser login plus API-backed dashboard using server-managed HttpOnly cookies and CSRF protection; replicate the authorization foundation for admin.
4. Add integration tests for login, resource authorization, campaign approval, qualified-impression idempotency, and ledger posting.
5. Introduce the worker boundary before moving expensive validation/media/notification behavior out of requests.

## Explicitly deferred or blocked

- Public hosting, paid services, live payments/payouts, real email, real Uber, and third-party ad activation require explicit authorization and credentials.
- Physical Android device verification requires available hardware.
- Legal, tax, KYC, insurance, rideshare-policy, advertising, privacy, and accessibility conclusions require qualified professional review.
