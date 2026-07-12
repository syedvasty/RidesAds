import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { apiBaseUrl, apiRequest, isSameOrigin, setSessionCookies } from '../../../../lib/session';

const credentials = z.object({ email: z.string().email(), password: z.string().min(1).max(256) });
export async function POST(request: NextRequest) {
  if (!isSameOrigin(request)) return NextResponse.json({ message: 'Invalid request origin' }, { status: 403 });
  const parsed = credentials.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ message: 'Enter a valid email and password' }, { status: 400 });
  let auth: Response;
  try { auth = await fetch(`${apiBaseUrl}/auth/login`, { method: 'POST', cache: 'no-store', headers: { 'content-type': 'application/json' }, body: JSON.stringify(parsed.data) }); }
  catch { return NextResponse.json({ message: 'The RidesAds API is unavailable. Please try again.' }, { status: 503 }); }
  if (!auth.ok) return NextResponse.json({ message: 'Email or password is incorrect' }, { status: 401 });
  const tokens = await auth.json();
  let authorization: Response;
  try { authorization = await apiRequest('/admin/reports/overview', tokens.accessToken); }
  catch { return NextResponse.json({ message: 'Unable to verify administrator access. Please try again.' }, { status: 503 }); }
  if (authorization.status === 403) {
    await fetch(`${apiBaseUrl}/auth/logout`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ refreshToken: tokens.refreshToken }) }).catch(() => undefined);
    return NextResponse.json({ message: 'This account does not have administrator access' }, { status: 403 });
  }
  if (!authorization.ok) return NextResponse.json({ message: 'Unable to verify administrator access' }, { status: 502 });
  const response = NextResponse.json({ authenticated: true });
  setSessionCookies(response, tokens);
  return response;
}
