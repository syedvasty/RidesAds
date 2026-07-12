# Payout integration

`PayoutProvider` supports creation and reconciliation. The default provider creates manual pending records. Stripe Connect and ACH implementations fail closed.

Real payouts require driver onboarding/KYC, destination tokenization, minimum thresholds, holds, suspension checks, administrator approval with reasons, webhook verification, failed-payment handling, reconciliation, and compensating ledger entries. Never edit historical earnings to represent a payout or reversal.
