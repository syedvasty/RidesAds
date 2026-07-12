# Earnings, offers, and analytics

Milestone 6 turns verified impressions into append-only economic records. No real payment, Stripe charge, or payout is enabled.

## Immutable ledgers

For each qualified impression in a verified passenger session, RidesAds creates two idempotent records:

- A driver earnings entry (`IMPRESSION_EARNING`)
- An advertiser campaign spend entry (`IMPRESSION_SPEND`)

Both records store the source impression, session, reference type, reference ID, rate, currency, and idempotency key. The default local-demo rates are 15¢ to the driver and 25¢ campaign spend per qualified impression, configured through `ledger.rates`. Campaign spend stops when the configured campaign budget has been consumed.

Balances are reconstructed from ledger entries; the wallet model does not contain an editable balance. Reversals will be implemented as compensating entries in the payout and fraud milestones rather than updates or deletions.

## Driver and advertiser views

- `GET /api/v1/finance/driver/earnings` returns today/week/month totals and pending, verified, available, and paid buckets.
- `GET /api/v1/finance/advertiser/analytics` returns estimated impression, spend, CPM, QR scan, scan-rate, and remaining-budget metrics, including campaign breakdowns.

Metrics explicitly report `estimated: true`; RidesAds does not claim unique-rider reach.

## QR offers

Advertiser owners and managers create offers and coupons. A QR code has an opaque public code and a destination URL; it can be tied to a campaign and creative. Public endpoints are:

- `GET /api/v1/q/{code}` for the privacy-safe landing data
- `POST /api/v1/q/{code}/scan` for an anonymous scan event
- `POST /api/v1/q/{code}/redeem` with a client idempotency UUID

The public flow stores no passenger identity, account, fingerprint, camera content, or audio. Redemption and coupon limits are enforced transactionally.
