# Deployment

RidesAds is cloud-neutral. Build the API and web images from `infrastructure/docker`; run PostgreSQL 16 with PostGIS, Redis 7, and private S3-compatible storage as managed services.

## Common production topology

- API: horizontally scaled stateless containers behind TLS termination.
- Database: Multi-AZ PostgreSQL/PostGIS with point-in-time recovery and encrypted backups.
- Redis: managed Redis with authentication, encryption, persistence appropriate to queues, and eviction disabled for job data.
- Storage/CDN: private object bucket; signed uploads/downloads; CDN only for approved ad media.
- Secrets: cloud secret manager injected at runtime. Never bake secrets into images.
- Observability: structured logs, correlation IDs, health probes, error tracking, metrics, and OpenTelemetry collector.

Apply migrations as a single pre-deployment job before rolling out API containers. Back up first, use expand/contract migrations for breaking changes, and roll back application images independently. Financial and audit records must never be removed by rollback scripts.

## AWS

Use ECS/EKS, RDS PostgreSQL with PostGIS, ElastiCache, S3/CloudFront, Secrets Manager, CloudWatch, and optional OpenTelemetry/Prometheus. Use IAM roles rather than static object-storage keys.

## Azure

Use Container Apps/AKS, Azure Database for PostgreSQL Flexible Server with PostGIS, Azure Cache for Redis, Blob Storage/CDN, Key Vault, Application Insights, and managed identities.

## Google Cloud

Use Cloud Run/GKE, Cloud SQL PostgreSQL with PostGIS, Memorystore, Cloud Storage/CDN, Secret Manager, Cloud Logging, and Workload Identity.

Test restores, migration rollback procedures, and object lifecycle policies before production launch.
