# Architecture

## Goals and boundaries

RidesAds is a modular monolith for the MVP, with strict domain boundaries and provider interfaces so high-volume services can be extracted later. The API is the authorization and policy boundary. Web and Android clients never make trust decisions or access private driver documents directly.

## Runtime topology

```mermaid
flowchart LR
  W[Advertiser/Admin Next.js] -->|REST + WebSocket| A[NestJS API]
  D[Driver Android] -->|REST + WebSocket| A
  P[Display Android] -->|REST + buffered telemetry| A
  A --> DB[(PostgreSQL + PostGIS)]
  A --> R[(Redis + BullMQ)]
  A --> S[(Private S3/MinIO)]
  A --> X[Provider interfaces]
```

The TypeScript projects use pnpm and Turborepo. Android applications remain independent Gradle modules and will share a Kotlin library. PostgreSQL is the source of truth; Redis holds ephemeral session state, rate limits, cache entries, and queues. Uploaded verification documents are private objects exposed only through short-lived signed URLs.

## Security decisions

- Argon2id password hashing; short-lived access JWTs; opaque, hashed refresh tokens rotated on every use.
- Backend-enforced permission checks with explicit role/permission mappings.
- Correlation IDs, structured logs, rate limiting, DTO validation, secure headers, and immutable audit/financial records.
- Passenger identity, camera, microphone, Uber credentials and unofficial integrations are out of scope by design.
- Exact telemetry retention is configurable; aggregates outlive raw location only where necessary.

## Domain modules

Identity, drivers, advertisers, campaigns, devices, sessions, telemetry, finance, fraud, notifications, support, integrations, and administration own their data and expose application services. Cross-domain work is coordinated with idempotent jobs and ledger entries rather than editable balance columns.

## Assumptions

Manual passenger-session start is the MVP trust input. It is validated against independent display and movement telemetry. A single weak fraud signal never bans an account. External providers are disabled unless configuration is both complete and explicitly enabled.
