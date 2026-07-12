# Passenger display Android application

Milestone 4 adds the native Android display project under `apps/display-android` with reusable networking and persistence in `apps/android-common`.

## Capabilities

- Display installation registration and pairing claim.
- Encrypted device credential storage; the raw credential is issued once after pairing and the API stores only its SHA-256 hash.
- Location-aware campaign manifest synchronization.
- Room-backed playlist and telemetry queue.
- Media download to application-private storage for offline image and video playback.
- WorkManager retry and synchronization when the network returns.
- Media3 muted video, image playback, first-party QR rendering, welcome and informational cards.
- Immersive landscape presentation with screen-on behavior and no camera or microphone permissions.
- Idempotent batches for playback, cache, screen, and application telemetry.

## Android setup

Open the `android` directory in Android Studio Ladybug or newer, install Android SDK 35 and JDK 17, then run the `display` configuration on an Android 8.0+ tablet or emulator. The debug API URL is `http://10.0.2.2:4000/`; change the `API_BASE_URL` build field for a physical device.

Location permission must be granted through Android settings in this milestone. Managed-device kiosk provisioning and a guided runtime permission screen remain production-hardening work.

## Display API

Authenticated display endpoints use `Authorization: Device <token>`:

- `POST /api/v1/display/heartbeat`
- `GET /api/v1/display/manifest`
- `POST /api/v1/display/telemetry/batch`

The demo tablet token is `ridesads-display-demo-token`. It is for local seeded data only.

## Current limitations

The app caches campaign files but does not yet enforce storage quotas or cryptographic file checksums. Manifest URLs use the development object-storage URL; production requires signed CDN URLs. Foreground integrity signals are advisory and become validation inputs in Milestone 5 rather than standalone proof of an impression.
