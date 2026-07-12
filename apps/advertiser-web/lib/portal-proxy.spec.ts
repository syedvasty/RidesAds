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
  });
  it('blocks arbitrary endpoints, unsafe methods, and malformed identifiers', () => {
    expect(upstreamPath(['admin', 'reports'], 'GET')).toBeNull();
    expect(upstreamPath(['profile'], 'DELETE')).toBeNull();
    expect(upstreamPath(['campaigns', '../admin'], 'PUT')).toBeNull();
    expect(upstreamPath(['campaigns', id, 'approve'], 'POST')).toBeNull();
  });
});
