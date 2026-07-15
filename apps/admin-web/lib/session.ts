import type { NextRequest, NextResponse } from 'next/server';

export const ACCESS_COOKIE = 'ridesads_admin_access';
export const REFRESH_COOKIE = 'ridesads_admin_refresh';
export const apiBaseUrl = process.env.API_INTERNAL_URL ?? (process.env.API_INTERNAL_HOSTPORT ? `http://${process.env.API_INTERNAL_HOSTPORT}/api/v1` : 'http://localhost:4000/api/v1');
type Tokens = { accessToken: string; refreshToken: string; expiresIn: number };
const options = { httpOnly: true, secure: process.env.NODE_ENV === 'production', sameSite: 'strict' as const, path: '/' };

export function setSessionCookies(response: NextResponse, tokens: Tokens) {
  response.cookies.set(ACCESS_COOKIE, tokens.accessToken, { ...options, maxAge: tokens.expiresIn });
  response.cookies.set(REFRESH_COOKIE, tokens.refreshToken, { ...options, maxAge: 30 * 24 * 60 * 60 });
}
export function clearSessionCookies(response: NextResponse) {
  response.cookies.set(ACCESS_COOKIE, '', { ...options, maxAge: 0 });
  response.cookies.set(REFRESH_COOKIE, '', { ...options, maxAge: 0 });
}
export function isSameOrigin(request: NextRequest) { return Boolean(request.headers.get('origin')) && request.headers.get('origin') === request.nextUrl.origin; }
export function apiRequest(path: string, accessToken: string, init?: RequestInit) { return fetch(`${apiBaseUrl}${path}`, { ...init, cache: 'no-store', headers: { 'content-type': 'application/json', authorization: `Bearer ${accessToken}`, ...init?.headers } }); }
export async function refreshSession(request: NextRequest) {
  const refreshToken = request.cookies.get(REFRESH_COOKIE)?.value;
  if (!refreshToken) return null;
  const response = await fetch(`${apiBaseUrl}/auth/refresh`, { method: 'POST', cache: 'no-store', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ refreshToken }) });
  return response.ok ? await response.json() as Tokens : null;
}
export async function authorizedRequest(request: NextRequest, path: string, init?: RequestInit) {
  let upstream = request.cookies.get(ACCESS_COOKIE)?.value ? await apiRequest(path, request.cookies.get(ACCESS_COOKIE)!.value, init) : null;
  let refreshed: Tokens | null = null;
  if (!upstream || upstream.status === 401) { refreshed = await refreshSession(request); if (refreshed) upstream = await apiRequest(path, refreshed.accessToken, init); }
  return { upstream, refreshed };
}
