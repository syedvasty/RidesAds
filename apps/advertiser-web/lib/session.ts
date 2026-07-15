import type { NextRequest, NextResponse } from 'next/server';

export const ACCESS_COOKIE = 'ridesads_advertiser_access';
export const REFRESH_COOKIE = 'ridesads_advertiser_refresh';
export const apiBaseUrl = process.env.API_INTERNAL_URL ?? (process.env.API_INTERNAL_HOSTPORT ? `http://${process.env.API_INTERNAL_HOSTPORT}/api/v1` : 'http://localhost:4000/api/v1');

type Tokens = { accessToken: string; refreshToken: string; expiresIn: number };

const cookieOptions = {
  httpOnly: true,
  secure: process.env.NODE_ENV === 'production',
  sameSite: 'strict' as const,
  path: '/',
};

export function setSessionCookies(response: NextResponse, tokens: Tokens) {
  response.cookies.set(ACCESS_COOKIE, tokens.accessToken, { ...cookieOptions, maxAge: tokens.expiresIn });
  response.cookies.set(REFRESH_COOKIE, tokens.refreshToken, { ...cookieOptions, maxAge: 30 * 24 * 60 * 60 });
}

export function clearSessionCookies(response: NextResponse) {
  response.cookies.set(ACCESS_COOKIE, '', { ...cookieOptions, maxAge: 0 });
  response.cookies.set(REFRESH_COOKIE, '', { ...cookieOptions, maxAge: 0 });
}

export function isSameOrigin(request: NextRequest) {
  const origin = request.headers.get('origin');
  if (!origin) return false;
  return origin === request.nextUrl.origin;
}

export async function apiRequest(path: string, accessToken: string, init?: RequestInit) {
  return fetch(`${apiBaseUrl}${path}`, {
    ...init,
    cache: 'no-store',
    headers: { 'content-type': 'application/json', authorization: `Bearer ${accessToken}`, ...init?.headers },
  });
}

export async function refreshSession(request: NextRequest) {
  const refreshToken = request.cookies.get(REFRESH_COOKIE)?.value;
  if (!refreshToken) return null;
  const response = await fetch(`${apiBaseUrl}/auth/refresh`, {
    method: 'POST',
    cache: 'no-store',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ refreshToken }),
  });
  return response.ok ? await response.json() as Tokens : null;
}

export async function authorizedRequest(request: NextRequest, path: string, init?: RequestInit) {
  let accessToken = request.cookies.get(ACCESS_COOKIE)?.value;
  let upstream = accessToken ? await apiRequest(path, accessToken, init) : null;
  let refreshed: Tokens | null = null;
  if (!upstream || upstream.status === 401) {
    refreshed = await refreshSession(request);
    if (refreshed) upstream = await apiRequest(path, refreshed.accessToken, init);
  }
  return { upstream, refreshed };
}
