import { NextRequest, NextResponse } from 'next/server';
import { ACCESS_COOKIE, apiRequest, clearSessionCookies, refreshSession, setSessionCookies } from '../../../lib/session';

export async function GET(request: NextRequest) {
  try {
    let accessToken = request.cookies.get(ACCESS_COOKIE)?.value;
    let profileResponse = accessToken ? await apiRequest('/advertisers/me', accessToken) : null;
    let refreshed = null;
    if (!profileResponse || profileResponse.status === 401) {
      refreshed = await refreshSession(request);
      if (refreshed) {
        accessToken = refreshed.accessToken;
        profileResponse = await apiRequest('/advertisers/me', accessToken!);
      }
    }
    if (!profileResponse?.ok) {
      const response = NextResponse.json({ message: 'Authentication required' }, { status: 401 });
      clearSessionCookies(response);
      return response;
    }
    const response = NextResponse.json({ advertiser: await profileResponse.json() });
    if (refreshed) setSessionCookies(response, refreshed);
    return response;
  } catch {
    return NextResponse.json({ message: 'The RidesAds API is unavailable. Please try again.' }, { status: 503 });
  }
}
