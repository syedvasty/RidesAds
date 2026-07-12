# Fraud review, support, and notifications

Milestone 7 adds operational review workflows without turning weak device signals into automatic account punishment.

Fraud-rule updates require an administrator-supplied reason in addition to enabled state, weight, and configuration. The reason and resulting rule metadata are written to the audit log. The admin portal confirms flag decisions and rule changes before sending them.

## Fraud scoring

Session validation invokes a configurable rule engine. The local rules cover missing heartbeat, stationary playback, screen-off playback, overlapping sessions, impossible speed, timestamp gaps, emulator signals, and display reuse across drivers. Each rule contributes a configurable weight; the aggregate risk score is capped at 100.

Triggered rules create deduplicated `FraudFlag` records and update the session’s advisory risk score. They do not suspend drivers, reject earnings, or disable devices automatically. Administrators and support agents can review flags as confirmed, dismissed, or monitoring, always with a reason. Only administrators can change rule configuration.

## Notifications

In-app notifications are persisted and can be marked read. Email and push use provider interfaces. Local providers write structured log messages and record provider delivery IDs; no external message is sent. Session flags, verified earnings, support replies, and support status changes currently emit notifications.

## Support

Drivers and advertisers can create categorized tickets, reply, register private attachment uploads, and view ticket history. Administrators and support agents can assign tickets, change priority/status, reply publicly, add internal notes, and resolve tickets. Internal notes are never returned by the requester endpoint.

Attachment URLs are MinIO development placeholders. Production requires signed uploads, malware scanning, and retention enforcement through the storage provider.

## Admin reporting

`GET /api/v1/admin/reports/overview` reports review-queue sizes, approved drivers, active campaigns, device availability, qualified impressions, and ledger totals. Financial values are reconstructed from immutable ledgers and metrics are explicitly marked as estimates.
