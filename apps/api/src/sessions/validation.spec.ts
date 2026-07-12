import { describe, expect, it } from 'vitest';
import { haversineMeters, scoreSession } from './validation';

describe('passenger session validation', () => {
  it('verifies a healthy moving session', () => {
    const result = scoreSession({ durationSeconds: 600, distanceMeters: 4000, heartbeatCount: 12, foregroundRatio: 1, completedPlaybacks: 3, maximumGapSeconds: 45, overlapping: false });
    expect(result.outcome).toBe('VERIFIED');
    expect(result.score).toBeGreaterThanOrEqual(70);
  });
  it('flags weak but reviewable evidence', () => {
    const result = scoreSession({ durationSeconds: 30, distanceMeters: 0, heartbeatCount: 1, foregroundRatio: .4, completedPlaybacks: 1, maximumGapSeconds: 60, overlapping: false });
    expect(result.outcome).toBe('FLAGGED');
  });
  it('penalizes overlapping sessions', () => {
    const clean = scoreSession({ durationSeconds: 300, distanceMeters: 1000, heartbeatCount: 5, foregroundRatio: 1, completedPlaybacks: 2, maximumGapSeconds: 30, overlapping: false });
    const overlap = scoreSession({ durationSeconds: 300, distanceMeters: 1000, heartbeatCount: 5, foregroundRatio: 1, completedPlaybacks: 2, maximumGapSeconds: 30, overlapping: true });
    expect(overlap.score).toBeLessThan(clean.score);
  });
  it('calculates realistic point distance', () => expect(haversineMeters({ latitude: 41.8781, longitude: -87.6298 }, { latitude: 41.881, longitude: -87.627 })).toBeGreaterThan(300));
});
