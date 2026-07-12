# Demo

Use these development-only accounts after seeding:

- `admin@ridesads.local`
- `advertiser@ridesads.local`
- `driver@ridesads.local`
- Password: `RidesAdsDemo123!`

Start infrastructure, migrate, seed, and simulate:

```bash
docker compose up -d
pnpm db:migrate
pnpm demo:reset
pnpm demo:simulate
```

The seed contains an approved driver, paired display, approved Chicago campaign, creative, Downtown targeting, verified historical ride, qualified impression, earnings/spend entries, QR offer, fraud review item, notification, support ticket, mock payment, and pending manual payout.

The simulator creates a new historical work/passenger session, Chicago GPS movement, heartbeats, playback start/completion, validation, impression qualification, ledger postings, fraud scoring, and anonymous QR scan. It returns the created IDs and outcomes as JSON.

The paired demo tablet token is `ridesads-display-demo-token` using `Authorization: Device <token>`. This credential and all demo passwords are local-only.
