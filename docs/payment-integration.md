# Payment integration

`PaymentProvider` supports reserve, capture, and refund with mandatory idempotency keys. Local operations use the deterministic mock provider. The Stripe skeleton is disabled and contains no live API calls.

Production enablement requires Stripe credentials in a secret manager, webhook signature verification, reconciliation jobs, test-mode certification, explicit real-transaction configuration, and accounting review. Tests must never make real charges.
