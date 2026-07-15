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
    expect(reviewUpstreamPath(['payouts'], 'GET')).toBe('/financial-operations/admin/payouts');
    expect(reviewUpstreamPath(['payouts', id, 'approve'], 'POST')).toBe(`/financial-operations/admin/payouts/${id}/approve`);
    expect(reviewUpstreamPath(['payouts', 'reconcile'], 'POST')).toBe('/financial-operations/admin/reconciliation/run');
    expect(reviewUpstreamPath(['payments'], 'GET')).toBe('/financial-operations/admin/payments');
    expect(reviewUpstreamPath(['payments', id, 'refund'], 'POST')).toBe(`/financial-operations/admin/payments/${id}/refund`);
    expect(reviewUpstreamPath(['earnings', id, 'reverse'], 'POST')).toBe(`/financial-operations/admin/earnings/${id}/reverse`);
    expect(reviewUpstreamPath(['support', id, 'attachments'], 'POST')).toBe(`/support/admin/tickets/${id}/attachments`);
    expect(reviewUpstreamPath(['devices', id, 'revoke'], 'DELETE')).toBe(`/admin/reports/devices/${id}/revoke`);
    expect(reviewUpstreamPath(['audit-logs'], 'GET')).toBe('/admin/reports/audit-logs');
    expect(reviewUpstreamPath(['feature-flags', 'new.checkout'], 'PATCH')).toBe('/admin/reports/feature-flags/new.checkout');
    expect(reviewUpstreamPath(['privacy', 'legal-holds'], 'GET')).toBe('/admin/privacy/legal-holds');
    expect(reviewUpstreamPath(['privacy', 'legal-holds', id], 'DELETE')).toBe(`/admin/privacy/legal-holds/${id}`);
    expect(reviewUpstreamPath(['queue', 'failed'], 'GET')).toBe('/admin/queue/failed');
  });
  it('blocks malformed identifiers and non-review operations', () => {
    expect(reviewUpstreamPath(['drivers', '../users', 'review'], 'POST')).toBeNull();
    expect(reviewUpstreamPath(['campaigns', id, 'delete'], 'POST')).toBeNull();
    expect(reviewUpstreamPath(['payouts'], 'DELETE')).toBeNull();
    expect(reviewUpstreamPath(['campaigns'], 'DELETE')).toBeNull();
    expect(reviewUpstreamPath(['fraud', 'rules', '../ADMIN'], 'PATCH')).toBeNull();
  });
});
