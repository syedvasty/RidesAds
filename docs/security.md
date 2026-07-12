# Security overview

Passwords use Argon2id. Access tokens are short lived; opaque refresh tokens are hashed, rotated, and revocable. Device credentials are separate from user sessions and stored encrypted on Android. Backend guards enforce roles and resource ownership.

Uploaded driver/support/media objects are private. Development upload URLs are placeholders; production must use short-lived signed URLs, MIME and signature inspection, malware scanning, image/video decoding, moderation, and quarantine before availability.

Administrative decisions, fraud reviews, campaign/driver approval, and support actions are audited. Financial ledgers are append-only application records with idempotency keys. Provider tokens are represented by encrypted secret-manager references, never plaintext database columns.

Production requirements include TLS, database/storage encryption, managed secret rotation, CSP/secure headers, CSRF protection for cookie-based web sessions, distributed rate limiting, account lockout, dependency scanning, container scanning, SAST, backup restore tests, and incident response procedures.
