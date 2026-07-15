import { describe, expect, it } from 'vitest';
import { validateEnvironment } from './environment';

const valid = {
  DATABASE_URL: 'postgresql://localhost/ridesads',
  REDIS_URL: 'redis://localhost:6379',
  JWT_ACCESS_SECRET: 'a'.repeat(32),
  JWT_REFRESH_SECRET: 'b'.repeat(32),
};

describe('environment validation', () => {
  it('accepts independent strong secrets', () => expect(validateEnvironment(valid)).toMatchObject({ NODE_ENV: 'development' }));
  it('rejects missing database configuration', () => expect(() => validateEnvironment({ ...valid, DATABASE_URL: '' })).toThrow(/DATABASE_URL/));
  it('rejects reused JWT secrets', () => expect(() => validateEnvironment({ ...valid, JWT_REFRESH_SECRET: valid.JWT_ACCESS_SECRET })).toThrow(/different/));
  it('prevents real transactions outside production', () => expect(() => validateEnvironment({ ...valid, REAL_TRANSACTIONS_ENABLED: 'true', PAYMENT_PROVIDER: 'stripe' })).toThrow(/production/));
  it('fails closed when production media security is not configured',()=>expect(()=>validateEnvironment({...valid,NODE_ENV:'production'})).toThrow(/S3_BUCKET/));
});
