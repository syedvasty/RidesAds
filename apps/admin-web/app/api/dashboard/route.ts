import { NextRequest, NextResponse } from 'next/server';
import { ACCESS_COOKIE, apiRequest, clearSessionCookies, refreshSession, setSessionCookies } from '../../../lib/session';

async function load(accessToken: string) {
  const paths = ['/admin/reports/overview', '/admin/driver-verifications', '/admin/campaigns', '/admin/passenger-sessions/flagged', '/admin/fraud/flags'];
  const responses = await Promise.all(paths.map(path => apiRequest(path, accessToken)));
  return responses;
}
export async function GET(request: NextRequest) {
  try {
    let responses = request.cookies.get(ACCESS_COOKIE)?.value ? await load(request.cookies.get(ACCESS_COOKIE)!.value) : null;
    let refreshed = null;
    if (!responses || responses.some(response => response.status === 401)) {
      refreshed = await refreshSession(request);
      if (refreshed) responses = await load(refreshed.accessToken);
    }
    if (!responses || responses.some(response => response.status === 401 || response.status === 403)) {
      const response = NextResponse.json({ message: 'Authentication required' }, { status: 401 });
      clearSessionCookies(response);
      return response;
    }
    if (responses.some(response => !response.ok)) return NextResponse.json({ message: 'One or more operations feeds failed' }, { status: 502 });
    const [overview, drivers, campaigns, sessions, fraudFlags] = await Promise.all(responses.map(response => response.json()));
    const response = NextResponse.json({ overview, drivers, campaigns, sessions, fraudFlags });
    if (refreshed) setSessionCookies(response, refreshed);
    return response;
  } catch { return NextResponse.json({ message: 'The RidesAds API is unavailable. Please try again.' }, { status: 503 }); }
}
