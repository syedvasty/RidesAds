# RidesAds

RidesAds is a privacy-first, location-aware advertising MVP for rideshare vehicles. The eight implementation milestones cover authentication and onboarding, campaigns and geofencing, native Android offline display, session validation, impressions and immutable ledgers, QR offers and analytics, fraud/support/notifications, provider abstractions, demo automation, and deployment foundations.

## Local setup

Prerequisites: Node.js 22+, pnpm 10+, and Docker Desktop.

```bash
copy .env.example .env
docker compose up -d
pnpm install
pnpm db:generate
pnpm db:migrate
pnpm db:seed
pnpm dev
```

API: `http://localhost:4000/api/v1`; OpenAPI: `http://localhost:4000/docs`; advertiser portal: `http://localhost:3000`; admin portal: `http://localhost:3001`.

Run `pnpm demo:simulate` for a complete local ride-to-ledger simulation. Demo accounts and credentials are documented in `docs/demo.md`.

## Capability status

- Implemented: core backend vertical slices, PostGIS targeting, Android display source, offline telemetry, session validation, qualified impressions, immutable ledgers, analytics, offers, fraud review, support, notifications, audit logging, demo data/simulation, CI, and container definitions.
- Mocked: Uber, email, push, payments, payouts, and optional external ad-network inventory.
- Credential/approval-dependent: official Uber connection, Stripe, Stripe Connect/ACH, Google/Apple login, production object storage/CDN, and any external ad network.
- Incomplete for production: full interactive web/driver-app routes, asynchronous BullMQ workers, WebSocket fan-out, production media processing, browser/device E2E coverage, signed storage, and operational/security certification.

Read [product limitations](docs/product-limitations.md) before treating the repository as launch-ready.
