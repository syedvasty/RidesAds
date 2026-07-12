# Work sessions, passenger sessions, and impressions

Milestone 5 connects the driver and passenger-display workflows without claiming access to Uber trip state.

## Session lifecycle

An approved driver starts one work session, then starts one passenger session using a paired display. Overlapping active passenger sessions are rejected. Ending the passenger session moves it to pending verification and immediately evaluates the available evidence. A work session cannot end while a passenger session is active.

Driver endpoints are under `/api/v1/driver/sessions`. The display manifest includes the active passenger-session UUID. Android persists that UUID with buffered events, allowing delayed offline uploads to retain the correct session association.

## Validation

The validator scores duration, GPS distance, heartbeat count, screen/foreground ratio, completed playback, timestamp continuity, and overlapping sessions. Weights and thresholds are stored under the `session.validation` system setting. Default outcomes are:

- 70–100: verified
- 40–69: flagged for human review
- Below 40: rejected

The score, component values, effective configuration, movement metrics, and outcome are persisted. This is an MVP risk score, not proof of an Uber trip. Future official reconciliation can add independent evidence through the integration provider.

## Impression qualification

Raw display events remain immutable and idempotent. The validator normalizes playback events and creates one impression per completed source event. A qualified impression requires:

- A verified passenger session
- An approved campaign/creative association
- Foreground and screen evidence meeting the configured ratio
- At least the configured visible duration
- A source event that has not already produced an impression

Invalid impressions retain an explicit reason and evidence JSON. Administrators can verify or reject flagged sessions with a mandatory reason; verification recalculates impressions using the saved duration and visibility evidence.

## Limitations

Distance currently uses heartbeat location samples and Haversine segments. Impossible travel, proximity between driver and display, repeated-pattern detection, and device-reuse risk are expanded in Milestone 7. Validation will move to BullMQ when asynchronous job infrastructure is activated.
