# Password-protected staging deployment

RidesAds must reach a protected staging environment before any public launch. The staging topology uses separate advertiser, admin, and API hostnames behind automatic TLS and HTTP basic authentication. Database, Redis, MinIO, Mailpit, API, and portal container ports bind to loopback only; the edge is the only public ingress.

## Required host inputs

- A Linux host with Docker Engine and Compose, persistent disks, and inbound TCP 80/443.
- Three DNS records pointing to the host, such as `ads-staging`, `admin-staging`, and `api-staging`.
- Independent 32+ character JWT access and refresh secrets.
- A staging username and a Caddy-compatible password hash. Never store the plaintext password or hash in Git.
- Staging-only database and object-storage credentials. Do not reuse local examples or production credentials.

## Release sequence

1. Build all three application images from the exact release commit.
2. Start PostgreSQL, Redis, and private object storage and wait for health checks.
3. Run the one-shot `migrate` service. Stop if migration deployment fails.
4. Start the API and both portals and wait for readiness.
5. Start the `staging-edge` profile after DNS resolves.
6. Verify unauthenticated requests receive `401`, authenticated portal requests receive security headers, and all direct service ports are unreachable remotely.
7. Run the critical browser/API workflow and Android live-network checks using staging-only accounts.

## Rollback

Keep the previous image digests and database backup. If application health or the smoke workflow fails, route back to the prior images. Do not reverse a schema migration by editing production data manually; follow a reviewed forward-fix or tested restore procedure.

## Current blockers

Docker is not currently available in the local RidesAds workspace, so these containers and the migration job have not yet been executed. No host, DNS records, remote repository, or staging secrets have been supplied. Accordingly, staging is prepared but not deployed or verified.
