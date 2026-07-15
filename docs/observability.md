# Observability and SLO runbook

The API emits JSON request logs with correlation IDs; the worker emits JSON job lifecycle logs. Forward Render logs to the selected error/logging vendor and redact secrets at the destination. Request bodies, authorization headers, tokens, and uploaded media are intentionally absent from application logs.

## Metrics

`GET /metrics` exposes Prometheus text only when `Authorization: Bearer <METRICS_TOKEN>` is present. It includes request totals/duration, BullMQ state counts, uptime, and resident memory. Store the Blueprint-generated token in the monitoring vendor, never in Git.

Minimum dashboard panels:

- API request rate, 4xx/5xx ratio, and average duration by normalized route.
- Render CPU/memory/restarts for API, worker, portals, Key Value, and PostgreSQL.
- BullMQ waiting, delayed, active, and failed jobs.
- PostgreSQL connections, storage, slow queries, and transaction failures.
- Media scan failures, email delivery failures, payout failures, and reconciliation age from structured events/audit data.

## Private-MVP SLOs and alerts

- API availability: 99.5% over 30 days, measured as non-5xx requests excluding `/live`.
- API latency: 95% under 750 ms over five minutes, excluding upload bytes and external-provider operations.
- Queue freshness: oldest waiting job under five minutes; page when waiting jobs exceed 100 for 10 minutes.
- Error budget: page on 5xx above 5% for five minutes or 2% for 15 minutes.
- Readiness: page after three consecutive `/ready` failures; liveness failure should trigger Render restart investigation.
- Dead letters: alert on any new failed job; operator inspects `GET /api/v1/admin/queue/failed` and replays only after the cause is fixed.
- PostgreSQL: warn at 70% storage/connections and page at 85%.

Configure one warning destination and one paging destination in the chosen vendor. Test every alert in staging and record the result before launch.

## Tracing and errors

Propagate the response `x-correlation-id` through support reports and provider metadata. Connect the chosen OpenTelemetry-compatible tracing/error vendor through Render log/OTLP configuration after vendor selection; do not send document contents, precise raw GPS payloads, credentials, or authorization headers. A vendor choice and credentials are external launch steps, so the Blueprint does not silently select a paid service.

## Queue replay

Failed jobs retain only their normal job payload in private Redis. Admin endpoints return metadata without payload contents. Replay calls BullMQ retry on the existing job ID, preserving the original idempotency boundary. Never delete a failed job before its incident and audit evidence are captured.
