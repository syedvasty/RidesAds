# Public launch checklist

## Automated repository gates

- `pnpm install --frozen-lockfile`
- `pnpm db:generate && pnpm typecheck && pnpm lint && pnpm test && pnpm build`
- `pnpm exec playwright install chromium && pnpm test:e2e`
- `pnpm validate:render`
- GitHub Android CI passes with JDK 17, SDK 35, unit tests, lint, and both debug APK assemblies.
- Container image builds and dependency/security scans pass with no accepted Critical/High findings.
- The CI database job applies the complete migration history to PostgreSQL 15/PostGIS, verifies schema invariants, creates a custom-format backup, restores it into a second database, re-verifies the restored schema, boots the compiled API, and receives a healthy `/ready` response from PostgreSQL and Redis.

## Staging gates

- Deploy the Blueprint to a non-production Render environment with separate bucket/provider credentials.
- Apply all migrations to an empty managed PostgreSQL database; snapshot it, restore into a second database, and verify `/ready` and core workflows.
- Exercise a backward-compatible release rollback. Do not attempt to reverse migrations with `migrate reset`.
- Run advertiser and admin browser workflows for authentication, authorization boundaries, campaign upload/scan/review, support, privacy, payout preparation, and reporting.
- Run both Android apps on physical API-35-compatible devices through offline/reconnect, document upload, session recovery, credential revocation, and notification flows.
- Run concurrent wallet, payout, refund, qualified-impression, and idempotent replay tests against managed PostgreSQL/Key Value.
- Run load tests until private-MVP SLO thresholds are understood; set Render instance limits from observed CPU, memory, database connections, and queue latency.

Run the bounded staging smoke test only against an authorized target. The hostname confirmation and explicit opt-in prevent accidental execution:

```sh
LOAD_TEST_URL=https://staging-api.example.com \
LOAD_TEST_CONFIRM_HOST=staging-api.example.com \
ALLOW_LOAD_TEST=YES \
LOAD_TEST_PATH=/ready \
LOAD_TEST_CONCURRENCY=5 \
LOAD_TEST_DURATION_SECONDS=30 \
pnpm load:smoke
```

The command fails when the error rate exceeds 1% or p95 exceeds 750 ms unless staging-specific thresholds are explicitly supplied.

## External/manual gates

- Configure private storage lifecycle/CORS, malware scanner, video processor, Resend DNS, monitoring/error/tracing vendor, dashboards, alerts, backup retention, and paging contacts.
- Complete Uber/ad-network/payment/payout provider approvals and webhook signature/replay-window implementation before enabling each provider.
- Obtain legal, privacy, tax/KYC, insurance, advertising, rideshare-policy, accessibility, Play distribution, and security review appropriate to launch jurisdictions.
- Create the first administrator through `pnpm create-admin`, remove temporary credentials, rotate operational secrets, and test account recovery.
- Keep `REAL_TRANSACTIONS_ENABLED=false` until live payment/payout adapters and reconciliation have independent approval.
