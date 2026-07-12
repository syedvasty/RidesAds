import { NextRequest, NextResponse } from 'next/server';
import { accountPath } from '../../../../lib/account-policy';
import { apiBaseUrl, isSameOrigin } from '../../../../lib/session';
export async function POST(request: NextRequest, context: { params: Promise<{ action: string }> }) {
  if (!isSameOrigin(request)) return NextResponse.json({ message: 'Invalid request origin' }, { status: 403 });
  const path = accountPath((await context.params).action);
  if (!path) return NextResponse.json({ message: 'Operation not allowed' }, { status: 404 });
  try {
    const upstream = await fetch(`${apiBaseUrl}${path}`, { method: 'POST', cache: 'no-store', headers: { 'content-type': 'application/json' }, body: await request.text() });
    if (upstream.status === 204) return new NextResponse(null, { status: 204 });
    const payload = await upstream.json().catch(() => ({ message: 'Unexpected API response' }));
    return NextResponse.json(payload, { status: upstream.status });
  } catch { return NextResponse.json({ message: 'The RidesAds API is unavailable. Please try again.' }, { status: 503 }); }
}
