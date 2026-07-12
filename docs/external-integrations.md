# External integrations

All integrations are selected through configuration and fail closed.

| Integration | Local provider | Production status |
|---|---|---|
| Uber | deterministic mock | Disabled skeleton; requires official approval, documented scopes and endpoints |
| Object storage | MinIO | S3-compatible adapter, credentials required |
| Email/push | structured logger | Provider adapter deferred |
| Payments | mock idempotent wallet | Stripe skeleton deferred and disabled |
| Payouts | manual admin workflow | Stripe Connect/ACH require onboarding and explicit enablement |
| Ad network | house/mock inventory | Google placeholder only; no unsupported display integration |
| Maps | OSM-compatible GeoJSON | Mapbox/Google adapters may be added with credentials |

OAuth tokens will be encrypted with an envelope key service; the database stores ciphertext metadata or secret-manager references, never plaintext tokens. RidesAds never accepts Uber passwords, scrapes Uber, reads notifications, or uses accessibility interception.
