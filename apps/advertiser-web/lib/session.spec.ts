import { NextRequest, NextResponse } from 'next/server';
import { describe, expect, it } from 'vitest';
import { ACCESS_COOKIE, clearSessionCookies, isSameOrigin, REFRESH_COOKIE, setSessionCookies } from './session';

describe('advertiser browser session', () => {
  it('accepts only an exact same-origin mutation', () => {
    const valid = new NextRequest('http://localhost:3000/api/session/login', { headers: { origin: 'http://localhost:3000' } });
    const forged = new NextRequest('http://localhost:3000/api/session/login', { headers: { origin: 'https://attacker.example' } });
    const missing = new NextRequest('http://localhost:3000/api/session/login');
    expect(isSameOrigin(valid)).toBe(true);
    expect(isSameOrigin(forged)).toBe(false);
    expect(isSameOrigin(missing)).toBe(false);
  });

  it('stores tokens only in HttpOnly strict cookies', async () => {
    const response = NextResponse.json({ authenticated: true });
    setSessionCookies(response, { accessToken: 'access-secret', refreshToken: 'refresh-secret', expiresIn: 900 });
    const cookies = response.headers.getSetCookie().join(';');
    expect(cookies).toContain(`${ACCESS_COOKIE}=access-secret`);
    expect(cookies).toContain(`${REFRESH_COOKIE}=refresh-secret`);
    expect(cookies).toContain('HttpOnly');
    expect(cookies).toContain('SameSite=strict');
    expect(await response.json()).toEqual({ authenticated: true });
  });

  it('expires both cookies on logout', () => {
    const response = NextResponse.json({ authenticated: false });
    clearSessionCookies(response);
    const cookies = response.headers.getSetCookie().join(';');
    expect(cookies).toContain(`${ACCESS_COOKIE}=`);
    expect(cookies).toContain(`${REFRESH_COOKIE}=`);
    expect(cookies.match(/Max-Age=0/g)).toHaveLength(2);
  });
});
