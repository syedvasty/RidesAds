# Driver onboarding and display pairing

Milestone 2 implements the backend workflow through versioned REST endpoints. All driver and administrative endpoints require an access token, and administrative review is enforced by roles at the API boundary.

## Driver workflow

1. `PUT /api/v1/drivers/me` saves legal identity, contact details, agreement acceptance and one vehicle.
2. `POST /api/v1/drivers/me/documents` registers private document metadata and returns a development upload instruction. Production must replace the mock URL with a cryptographically signed object-storage URL.
3. `POST /api/v1/drivers/me/verification/submit` verifies that the agreement, vehicle and all four required document types exist.
4. `GET /api/v1/drivers/me` returns current verification history and paired device status.

Document objects remain private and are never returned to the display application.

## Administrative review

`GET /api/v1/admin/driver-verifications` returns the review queue. `POST /api/v1/admin/driver-verifications/{id}/review` applies a constrained state transition. Rejections, suspensions and information requests require a reason. Each transition creates both verification history and a platform audit record.

## Device pairing

1. The display calls `POST /api/v1/devices/register` with its stable installation ID and public key.
2. An approved driver calls `POST /api/v1/devices/pairings` with the device UUID.
3. The API returns a six-digit code and independent 256-bit token valid for ten minutes; the QR payload contains both.
4. The display calls `POST /api/v1/devices/pairings/claim`.
5. The driver can list devices or revoke a pairing.

Only token hashes are stored. Old unclaimed pairing attempts are revoked when new credentials are generated.
