# Render deployment

## Architecture and prerequisites

The Blueprint provisions the NestJS API, BullMQ worker, advertiser portal, admin portal, private PostgreSQL/PostGIS database, and private Render Key Value. Media remains in an external private S3-compatible bucket because Render does not provide object storage.

Before deployment, have a Render account connected to the public GitHub repository, a private S3-compatible bucket with CORS allowing browser `PUT` requests from both portals, a verified Resend sender/domain, an HTTPS malware-scanner endpoint, and an HTTPS video-processing endpoint.

## Deploy the Blueprint

1. In Render, select **New > Blueprint**, connect the GitHub repository, and select `render.yaml` on the default branch.
2. Enter every value Render marks `sync: false` on `ridesads-api`: the S3 credentials/configuration, Resend key/sender, malware scanner URL/key, and media processor URL/key. The Blueprint securely copies those API values to the worker and retention job using service environment references, so each secret is entered only once. Keys are optional only when the service authenticates through another private mechanism.
3. Apply the Blueprint. Render creates `DATABASE_URL` and `REDIS_URL`, generates both JWT secrets, and wires service hostnames and the API's private `hostport` automatically.
4. Verify `https://<api-host>/live`, `/ready`, and `/health`. `/ready` must report the database, Redis, and queue as healthy.

The API `preDeployCommand` runs `prisma migrate deploy` before each release. The initial migration enables PostGIS. Production deploys never invoke the demo seed. The `ridesads-retention` cron runs privacy retention daily at 03:00 UTC.

## Environment variables

The complete contract is in `.env.render.example`. Blueprint-managed values are labeled automatic. Required manual values are the S3 and Resend entries listed above. Partner and payment credentials are optional while their providers remain disabled/mock. For a custom domain, add it to the appropriate Render service and add its exact origin to `CORS_ORIGINS`.

## Operations

Run migrations manually from an API Shell only when recovery requires it:

```sh
pnpm db:migrate:deploy
```

Seed demo data only in a disposable non-production database:

```sh
pnpm db:seed
```

Create the first administrator from an API Shell using temporary environment values (never place the password in shell history):

```sh
ADMIN_EMAIL='owner@example.com' ADMIN_PASSWORD='<strong-random-password>' pnpm create-admin
```

Remove those temporary variables afterward. Running the command again rotates the selected account's password, verifies it, grants `ADMIN`, revokes sessions, and writes an audit event.

## Troubleshooting

- Build failure: confirm Node 22 and the committed `pnpm-lock.yaml`; the Blueprint uses `--frozen-lockfile`.
- Migration failure: inspect the API pre-deploy log and confirm `DATABASE_URL` references the managed database. Do not use `prisma migrate dev` in production.
- `/ready` failure: inspect its component result, then the managed PostgreSQL/Key Value events and API logs.
- Upload failure: verify bucket policy remains private, credentials allow object read/write, endpoint/region match, and bucket CORS permits portal origins.
- Email failure: verify the Resend sender and API key; notification rows preserve delivery failure details.
- Media remains quarantined: inspect worker failures and verify scanner/processor contracts, private bucket access, and response keys.
- Retention failure: inspect the `ridesads-retention` cron log; legal holds intentionally leave matching requests in `HELD`.
- Portal 5xx: verify `API_INTERNAL_HOSTPORT` is still sourced from `ridesads-api`.

## Rollback

Use Render **Rollback** on each affected service to restore a known-good deploy. Roll back portals/worker before the API when coordinating a release. Database migrations must remain backward compatible; Prisma does not automatically reverse them. For a destructive schema incident, stop writes, restore a managed PostgreSQL backup to a new database, update the Blueprint/database reference, validate `/ready`, and then resume traffic. Never run `migrate reset` in production.
