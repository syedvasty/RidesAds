import { describe, expect, it } from 'vitest';
import { advertiserNavigation } from './navigation';

describe('advertiser navigation', () => {
  it('uses unique, keyboard-addressable application routes', () => {
    const hrefs = advertiserNavigation.map(item => item.href);
    expect(new Set(hrefs).size).toBe(hrefs.length);
    expect(hrefs.every(href => href.startsWith('/'))).toBe(true);
  });
  it('includes campaign, billing, support, and account destinations', () => {
    expect(advertiserNavigation.map(item => item.label)).toEqual(expect.arrayContaining(['Campaigns', 'Billing', 'Support', 'Settings']));
  });
});
