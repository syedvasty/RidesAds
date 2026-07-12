# Manual launch inputs

The application should be deployable without source edits once the following operator-owned inputs are supplied. Approval-dependent providers remain disabled until their contracts and credentials are available.

## Required for protected internet staging

- Hosting capable of running the API, two Next.js portals, a worker, and migration jobs.
- Managed PostgreSQL with PostGIS, managed Redis, and private S3-compatible object storage.
- Advertiser, admin, and API domains with DNS control and TLS termination.
- Independent high-entropy JWT secrets and staging access credentials.
- Transactional email credentials and a verified sender/domain.
- Error tracking, metrics, log retention, alert destinations, and tested backups.

## Approval-dependent integrations

- Uber partnership approval, scopes/endpoints, client credentials, redirect URIs, webhook secrets, and policy review.
- Stripe/Stripe Connect or ACH approval and credentials only when real transactions are explicitly authorized.
- External advertising-network approval and supported display policy. House inventory remains the safe default.
- Apple/Google identity credentials if social login is enabled.
- Malware scanning, media moderation, and Android push credentials.

## Professional review

- Privacy policy, terms, driver agreement, retention schedule, and data-subject request process.
- Tax, KYC/AML, payout, insurance, rideshare-platform, advertising, accessibility, and employment-classification review.
- Claims review: reach remains estimated; RidesAds must not claim unique riders or store passenger identity.

No live payment, payout, Uber connection, external ad inventory, or public launch should be enabled merely because environment variables exist. Each requires passed integration tests, monitoring, rollback behavior, and an explicit launch decision.
