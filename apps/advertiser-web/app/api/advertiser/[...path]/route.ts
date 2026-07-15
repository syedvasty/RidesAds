import { NextRequest, NextResponse } from 'next/server';
import { authorizedRequest, clearSessionCookies, isSameOrigin, setSessionCookies } from '../../../../lib/session';
import { upstreamPath } from '../../../../lib/portal-proxy';
async function handle(request: NextRequest, context: { params: Promise<{ path: string[] }> }) {
  const parts = (await context.params).path;
  const mappedPath = upstreamPath(parts, request.method);
  if (!mappedPath) return NextResponse.json({ message: 'Operation not allowed' }, { status: 404 });
  const path = request.method === 'GET' ? `${mappedPath}${request.nextUrl.search}` : mappedPath;
  if (request.method !== 'GET' && !isSameOrigin(request)) return NextResponse.json({ message: 'Invalid request origin' }, { status: 403 });
  try {
    const body = ['POST','PUT','PATCH'].includes(request.method) && request.headers.get('content-type')?.includes('application/json') ? await request.text() : undefined;
    const { upstream, refreshed } = await authorizedRequest(request, path, { method: request.method, body });
    if (!upstream || upstream.status === 401 || upstream.status === 403) {
      const response = NextResponse.json({ message: upstream?.status === 403 ? 'You do not have permission for this action' : 'Authentication required' }, { status: upstream?.status ?? 401 });
      if (!upstream || upstream.status === 401) clearSessionCookies(response);
      return response;
    }
    const contentType = upstream.headers.get('content-type') ?? '';
    const response = contentType.includes('text/csv') ? new NextResponse(await upstream.text(), { status: upstream.status, headers: { 'content-type': contentType, 'content-disposition': upstream.headers.get('content-disposition') ?? 'attachment' } }) : NextResponse.json(upstream.status === 204 ? null : await upstream.json().catch(() => ({ message: 'Unexpected API response' })), { status: upstream.status });
    if (refreshed) setSessionCookies(response, refreshed);
    return response;
  } catch { return NextResponse.json({ message: 'The RidesAds API is unavailable. Please try again.' }, { status: 503 }); }
}
export const GET = handle;
export const POST = handle;
export const PUT = handle;
export const PATCH = handle;
export const DELETE = handle;
