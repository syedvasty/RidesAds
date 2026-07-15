import { describe, expect, it } from 'vitest';
import { rateLimitPolicy } from './distributed-rate-limit.middleware';
describe('distributed rate limit policy',()=>{it('applies strict limits to authentication and uploads',()=>{expect(rateLimitPolicy('/api/v1/auth/login').bucket).toBe('auth');expect(rateLimitPolicy('/api/v1/drivers/me/documents').bucket).toBe('upload')});it('gives telemetry an explicit high-volume bucket',()=>expect(rateLimitPolicy('/api/v1/display/telemetry/batch').bucket).toBe('telemetry'));});
