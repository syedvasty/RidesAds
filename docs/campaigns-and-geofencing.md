# Campaigns, creatives, and geofencing

Milestone 3 implements the advertiser-to-approval campaign lifecycle. Advertiser ownership is derived from organization membership on every request; client-provided advertiser IDs are never trusted.

## Advertiser workflow

- `PUT /api/v1/advertisers/me` creates or updates the owner's business profile and prepaid wallet shell.
- Owners and managers can add an already registered user as a manager or analyst.
- Managers can modify campaigns and creatives. Analysts have read-only campaign access.
- Campaigns can be created, edited while draft, duplicated, targeted, and submitted.

Submission requires at least one attached creative and one targeting rule. Submitted records cannot be edited without returning through a documented state transition.

## Creative specifications

Static images accept JPEG, PNG, or WebP up to 10 MB and must be at least 1024×600. Short videos accept MP4 up to 50 MB and 30 seconds. QR offers require an HTTPS destination. The development response contains a mock MinIO upload instruction; production must use a signed upload adapter plus media inspection and malware scanning.

## Review

The advertiser portal currently enables QR-offer creation and attachment. It intentionally blocks image/video upload attempts because the API response is still a development placeholder. Those formats remain unavailable in the production-facing workflow until the signed, private, inspected, and quarantined media pipeline in Milestone F is verified.

Administrators review creatives independently, then approve or reject submitted campaigns. A campaign cannot be approved until every attached creative is approved. Rejections require reasons, and all decisions create audit records and campaign history.

## Geography

Geofences accept Point, Polygon, and MultiPolygon GeoJSON. The API stores the original GeoJSON for portability and materializes PostGIS `geography` for spatial queries. Chicago demo zones can be listed through `GET /api/v1/geofences` and referenced from a `GEOFENCE` targeting rule.
