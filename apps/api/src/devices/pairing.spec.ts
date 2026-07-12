import { describe, expect, it } from 'vitest';
import { createPairingCredentials, hashPairingToken } from './pairing';
describe('device pairing credentials', () => {
  it('creates a six-digit code and high-entropy token', () => { const value = createPairingCredentials(); expect(value.code).toMatch(/^\d{6}$/); expect(value.token.length).toBeGreaterThan(32); });
  it('stores deterministic hashes instead of raw tokens', () => { const value = createPairingCredentials(); expect(hashPairingToken(value.token)).toMatch(/^[a-f0-9]{64}$/); expect(hashPairingToken(value.token)).not.toContain(value.token); });
});
