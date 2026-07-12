import { hash } from 'argon2';
import { describe, expect, it, vi } from 'vitest';
import { AuthService } from './auth.service';

function user(passwordHash: string, overrides: Record<string, unknown> = {}) {
  return { id: 'user-1', email: 'person@example.com', passwordHash, status: 'ACTIVE', emailVerifiedAt: new Date(), failedLoginAttempts: 0, lockedUntil: null, sessionVersion: 3, roles: [{ role: { code: 'ADVERTISER' } }], ...overrides };
}

describe('AuthService security lifecycle', () => {
  it('denies a correct password until email is verified', async () => {
    const passwordHash = await hash('CorrectPassword123!');
    const db = { user: { findUnique: vi.fn().mockResolvedValue(user(passwordHash, { status: 'PENDING_VERIFICATION', emailVerifiedAt: null })) } };
    const service = new AuthService(db as never, {} as never);
    await expect(service.login({ email: 'person@example.com', password: 'CorrectPassword123!' })).rejects.toThrow(/Email verification required/);
  });

  it('binds access tokens to the current session version', async () => {
    const passwordHash = await hash('CorrectPassword123!');
    const db = { user: { findUnique: vi.fn().mockResolvedValue(user(passwordHash)), update: vi.fn() }, refreshToken: { create: vi.fn().mockResolvedValue({}) } };
    const jwt = { signAsync: vi.fn().mockResolvedValue('signed-access-token') };
    const previous = process.env.JWT_ACCESS_SECRET; process.env.JWT_ACCESS_SECRET = 'a-secure-test-secret-that-is-over-32-characters';
    try {
      const result = await new AuthService(db as never, jwt as never).login({ email: 'person@example.com', password: 'CorrectPassword123!' });
      expect(result.accessToken).toBe('signed-access-token');
      expect(jwt.signAsync).toHaveBeenCalledWith(expect.objectContaining({ sub: 'user-1', sv: 3 }), expect.anything());
    } finally { process.env.JWT_ACCESS_SECRET = previous; }
  });

  it('treats reuse of a rotated refresh token as account compromise', async () => {
    const updateMany = vi.fn().mockResolvedValue({ count: 2 });
    const incrementVersion = vi.fn().mockResolvedValue({});
    const db = {
      refreshToken: { findUnique: vi.fn().mockResolvedValue({ id: 'token-1', userId: 'user-1', revokedAt: new Date(), expiresAt: new Date(Date.now() + 60_000), user: user('unused') }), updateMany },
      user: { update: incrementVersion },
      $transaction: vi.fn().mockImplementation((operations: Promise<unknown>[]) => Promise.all(operations)),
    };
    await expect(new AuthService(db as never, {} as never).refresh('reused-token')).rejects.toThrow(/all sessions revoked/);
    expect(updateMany).toHaveBeenCalledWith(expect.objectContaining({ where: { userId: 'user-1', revokedAt: null } }));
    expect(incrementVersion).toHaveBeenCalledWith(expect.objectContaining({ data: { sessionVersion: { increment: 1 } } }));
  });
});
