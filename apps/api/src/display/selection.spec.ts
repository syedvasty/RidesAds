import { describe, expect, it } from 'vitest';
import { campaignIsEligible } from './selection';
const base = { status: 'ACTIVE', startsAt: new Date('2026-01-01'), endsAt: new Date('2027-01-01'), targetingRules: [] };
describe('display campaign selection', () => {
  it('selects active campaigns in schedule', () => expect(campaignIsEligible(base, new Date('2026-07-11'), 'DISPLAY_TABLET', new Set())).toBe(true));
  it('rejects campaigns outside their schedule', () => expect(campaignIsEligible(base, new Date('2027-07-11'), 'DISPLAY_TABLET', new Set())).toBe(false));
  it('enforces geofence membership', () => expect(campaignIsEligible({ ...base, targetingRules: [{ type: 'GEOFENCE', config: { geofenceId: 'zone-1' } }] }, new Date('2026-07-11'), 'DISPLAY_TABLET', new Set(['zone-2']))).toBe(false));
});
