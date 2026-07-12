import { describe, expect, it } from 'vitest';
import { reviewUpstreamPath } from './review-proxy';
describe('admin review proxy policy', () => {
  const id = '70000000-0000-4000-8000-000000000001';
  it('allows only review queue reads and audited decisions', () => {
    expect(reviewUpstreamPath(['drivers'], 'GET')).toBe('/admin/driver-verifications');
    expect(reviewUpstreamPath(['drivers', id, 'review'], 'POST')).toBe(`/admin/driver-verifications/${id}/review`);
    expect(reviewUpstreamPath(['campaigns', id, 'review'], 'POST')).toBe(`/admin/campaigns/${id}/review`);
    expect(reviewUpstreamPath(['creatives', id, 'review'], 'POST')).toBe(`/admin/creatives/${id}/review`);
    expect(reviewUpstreamPath(['sessions', id, 'review'], 'POST')).toBe(`/admin/passenger-sessions/${id}/review`);
    expect(reviewUpstreamPath(['fraud', 'flags', id, 'review'], 'POST')).toBe(`/admin/fraud/flags/${id}/review`);
    expect(reviewUpstreamPath(['fraud', 'rules', 'TIMESTAMP_GAPS'], 'PATCH')).toBe('/admin/fraud/rules/TIMESTAMP_GAPS');
  });
  it('blocks malformed identifiers and non-review operations', () => {
    expect(reviewUpstreamPath(['drivers', '../users', 'review'], 'POST')).toBeNull();
    expect(reviewUpstreamPath(['campaigns', id, 'delete'], 'POST')).toBeNull();
    expect(reviewUpstreamPath(['payouts'], 'GET')).toBeNull();
    expect(reviewUpstreamPath(['campaigns'], 'DELETE')).toBeNull();
    expect(reviewUpstreamPath(['fraud', 'rules', '../ADMIN'], 'PATCH')).toBeNull();
  });
});
