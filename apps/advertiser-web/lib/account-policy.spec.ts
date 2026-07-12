import { describe, expect, it } from 'vitest';
import { accountPath } from './account-policy';
describe('public account proxy policy', () => {
  it('allows only account lifecycle endpoints', () => { expect(accountPath('register')).toBe('/auth/register'); expect(accountPath('confirm-reset')).toBe('/auth/password-reset/confirm'); });
  it('blocks arbitrary API paths', () => { expect(accountPath('admin')).toBeNull(); expect(accountPath('../campaigns')).toBeNull(); });
});
