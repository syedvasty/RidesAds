import { NextRequest, NextResponse } from 'next/server';
import { apiBaseUrl, clearSessionCookies, isSameOrigin, REFRESH_COOKIE } from '../../../../lib/session';

export async function POST(request: NextRequest) {
  if (!isSameOrigin(request)) return NextResponse.json({ message: 'Invalid request origin' }, { status: 403 });
  const refreshToken = request.cookies.get(REFRESH_COOKIE)?.value;
  if (refreshToken) await fetch(`${apiBaseUrl}/auth/logout`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ refreshToken }) }).catch(() => undefined);
  const response = NextResponse.json({ authenticated: false });
  clearSessionCookies(response);
  return response;
}
