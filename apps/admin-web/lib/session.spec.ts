import { NextRequest, NextResponse } from 'next/server';
import { describe, expect, it } from 'vitest';
import { ACCESS_COOKIE, clearSessionCookies, isSameOrigin, REFRESH_COOKIE, setSessionCookies } from './session';
describe('admin browser session', () => {
  it('rejects missing and cross-origin mutations', () => { expect(isSameOrigin(new NextRequest('http://localhost:3001/api/session/login'))).toBe(false); expect(isSameOrigin(new NextRequest('http://localhost:3001/api/session/login', { headers: { origin: 'https://attacker.example' } }))).toBe(false); expect(isSameOrigin(new NextRequest('http://localhost:3001/api/session/login', { headers: { origin: 'http://localhost:3001' } }))).toBe(true); });
  it('uses isolated HttpOnly strict admin cookies', async () => { const response = NextResponse.json({ authenticated: true }); setSessionCookies(response, { accessToken: 'access', refreshToken: 'refresh', expiresIn: 900 }); const cookies = response.headers.getSetCookie().join(';'); expect(cookies).toContain(`${ACCESS_COOKIE}=access`); expect(cookies).toContain(`${REFRESH_COOKIE}=refresh`); expect(cookies).toContain('HttpOnly'); expect(cookies).toContain('SameSite=strict'); expect(cookies).not.toContain('ridesads_advertiser'); });
  it('clears access and refresh cookies', () => { const response = NextResponse.json({}); clearSessionCookies(response); expect(response.headers.getSetCookie().join(';').match(/Max-Age=0/g)).toHaveLength(2); });
});
