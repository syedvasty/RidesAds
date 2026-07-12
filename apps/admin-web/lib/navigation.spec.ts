import { describe, expect, it } from 'vitest';
import { adminNavigation } from './navigation';

describe('admin navigation', () => {
  it('uses unique internal routes', () => {
    const hrefs = adminNavigation.map(item => item.href);
    expect(new Set(hrefs).size).toBe(hrefs.length);
    expect(hrefs.every(href => href.startsWith('/'))).toBe(true);
  });
  it('exposes high-risk operational queues explicitly', () => {
    expect(adminNavigation.map(item => item.label)).toEqual(expect.arrayContaining(['Driver review', 'Campaign review', 'Fraud queue', 'Payouts', 'Audit logs']));
  });
});
