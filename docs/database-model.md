# Database model

The canonical executable model is `apps/api/prisma/schema.prisma`. UUID primary keys and UTC timestamps are used throughout. Audit, telemetry, and financial records are append-only at the application layer; soft deletion is reserved for mutable user-facing resources.

Core relationships:

```mermaid
erDiagram
  User ||--o{ UserRole : has
  Role ||--o{ UserRole : grants
  User ||--o| DriverProfile : owns
  User ||--o{ AdvertiserMember : joins
  Advertiser ||--o{ Campaign : funds
  Campaign ||--o{ Creative : contains
  DriverProfile ||--o{ Device : pairs
  DriverProfile ||--o{ DriverWorkSession : starts
  DriverWorkSession ||--o{ PassengerRideSession : contains
  PassengerRideSession ||--o{ Impression : qualifies
  PassengerRideSession ||--o{ DriverEarningsLedger : earns
  Campaign ||--o{ AdvertiserSpendLedger : spends
```

PostGIS geography columns and spatial indexes will be added in a SQL migration alongside the targeting implementation; Prisma models retain GeoJSON metadata until then. Balances are always reconstructed from ledger entries.
