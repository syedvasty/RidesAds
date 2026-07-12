import { NextRequest, NextResponse } from 'next/server';
import { authorizedRequest, clearSessionCookies, isSameOrigin, setSessionCookies } from '../../../../lib/session';
import { upstreamPath } from '../../../../lib/portal-proxy';
async function handle(request: NextRequest, context: { params: Promise<{ path: string[] }> }) {
  const parts = (await context.params).path;
  const path = upstreamPath(parts, request.method);
  if (!path) return NextResponse.json({ message: 'Operation not allowed' }, { status: 404 });
  if (request.method !== 'GET' && !isSameOrigin(request)) return NextResponse.json({ message: 'Invalid request origin' }, { status: 403 });
  try {
    const body = ['POST','PUT'].includes(request.method) && request.headers.get('content-type')?.includes('application/json') ? await request.text() : undefined;
    const { upstream, refreshed } = await authorizedRequest(request, path, { method: request.method, body });
    if (!upstream || upstream.status === 401 || upstream.status === 403) {
      const response = NextResponse.json({ message: upstream?.status === 403 ? 'You do not have permission for this action' : 'Authentication required' }, { status: upstream?.status ?? 401 });
      if (!upstream || upstream.status === 401) clearSessionCookies(response);
      return response;
    }
    const payload = upstream.status === 204 ? null : await upstream.json().catch(() => ({ message: 'Unexpected API response' }));
    const response = NextResponse.json(payload, { status: upstream.status });
    if (refreshed) setSessionCookies(response, refreshed);
    return response;
  } catch { return NextResponse.json({ message: 'The RidesAds API is unavailable. Please try again.' }, { status: 503 }); }
}
export const GET = handle;
export const POST = handle;
export const PUT = handle;
