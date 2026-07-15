import { describe, expect, it } from 'vitest';
import { upstreamPath } from './portal-proxy';

describe('advertiser portal proxy policy', () => {
  const id = '70000000-0000-4000-8000-000000000001';
  it('allows only the intended profile and campaign operations', () => {
    expect(upstreamPath(['profile'], 'PUT')).toBe('/advertisers/me');
    expect(upstreamPath(['campaigns'], 'POST')).toBe('/campaigns');
    expect(upstreamPath(['campaigns', id], 'PUT')).toBe(`/campaigns/${id}`);
    expect(upstreamPath(['campaigns', id, 'submit'], 'POST')).toBe(`/campaigns/${id}/submit`);
    expect(upstreamPath(['creatives'], 'POST')).toBe('/campaigns/creatives');
    expect(upstreamPath(['geofences'], 'GET')).toBe('/geofences');
    expect(upstreamPath(['campaigns', id, 'creatives'], 'POST')).toBe(`/campaigns/${id}/creatives`);
    expect(upstreamPath(['campaigns', id, 'targeting'], 'POST')).toBe(`/campaigns/${id}/targeting`);
    expect(upstreamPath(['offers'], 'GET')).toBe('/offers');
    expect(upstreamPath(['offers', id, 'coupons'], 'POST')).toBe(`/offers/${id}/coupons`);
    expect(upstreamPath(['analytics'], 'GET')).toBe('/finance/advertiser/analytics');
    expect(upstreamPath(['billing'], 'GET')).toBe('/finance/advertiser/billing');
    expect(upstreamPath(['support', 'tickets'], 'POST')).toBe('/support/tickets');
    expect(upstreamPath(['support', 'tickets', id, 'attachments'], 'POST')).toBe(`/support/tickets/${id}/attachments`);
    expect(upstreamPath(['profile', 'members'], 'POST')).toBe('/advertisers/me/members');
    expect(upstreamPath(['privacy', 'export'], 'GET')).toBe('/privacy/export');
    expect(upstreamPath(['privacy', 'deletion-requests'], 'POST')).toBe('/privacy/deletion-requests');
    expect(upstreamPath(['privacy', 'deletion-requests', id], 'DELETE')).toBe(`/privacy/deletion-requests/${id}`);
    expect(upstreamPath(['privacy', 'consents'], 'GET')).toBe('/privacy/consents');
    expect(upstreamPath(['account', 'sessions'], 'DELETE')).toBe('/auth/sessions');
    expect(upstreamPath(['account', 'sessions', id], 'DELETE')).toBe(`/auth/sessions/${id}`);
  });
  it('blocks arbitrary endpoints, unsafe methods, and malformed identifiers', () => {
    expect(upstreamPath(['admin', 'reports'], 'GET')).toBeNull();
    expect(upstreamPath(['profile'], 'DELETE')).toBeNull();
    expect(upstreamPath(['campaigns', '../admin'], 'PUT')).toBeNull();
    expect(upstreamPath(['campaigns', id, 'approve'], 'POST')).toBeNull();
    expect(upstreamPath(['report.csv'], 'POST')).toBeNull();
  });
});
