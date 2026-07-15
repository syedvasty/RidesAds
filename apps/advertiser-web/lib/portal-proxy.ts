const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export function upstreamPath(parts: string[], method: string) {
  if (parts.length === 1 && parts[0] === 'profile' && ['GET','PUT'].includes(method)) return '/advertisers/me';
  if (parts.length === 1 && parts[0] === 'campaigns' && ['GET','POST'].includes(method)) return '/campaigns';
  if (parts.length === 1 && parts[0] === 'creatives' && method === 'POST') return '/campaigns/creatives';
  if (parts.length === 3 && parts[0] === 'creatives' && uuid.test(parts[1]) && parts[2] === 'upload-complete' && method === 'POST') return `/campaigns/creatives/${parts[1]}/upload-complete`;
  if (parts.length === 1 && parts[0] === 'geofences' && method === 'GET') return '/geofences';
  if (parts.length === 1 && parts[0] === 'offers' && ['GET','POST'].includes(method)) return '/offers';
  if (parts.length === 3 && parts[0] === 'offers' && uuid.test(parts[1]) && parts[2] === 'coupons' && method === 'POST') return `/offers/${parts[1]}/coupons`;
  if (parts.length === 1 && parts[0] === 'analytics' && method === 'GET') return '/finance/advertiser/analytics';
  if (parts.length === 1 && parts[0] === 'billing' && method === 'GET') return '/finance/advertiser/billing';
  if (parts.length === 1 && parts[0] === 'report.csv' && method === 'GET') return '/finance/advertiser/report.csv';
  if (parts.length === 2 && parts[0] === 'wallet' && parts[1] === 'fund' && method === 'POST') return '/financial-operations/wallet/fund';
  if (parts.length === 2 && parts[0] === 'profile' && parts[1] === 'members' && method === 'POST') return '/advertisers/me/members';
  if (parts.length === 2 && parts[0] === 'support' && parts[1] === 'tickets' && ['GET','POST'].includes(method)) return '/support/tickets';
  if (parts.length === 4 && parts[0] === 'support' && parts[1] === 'tickets' && uuid.test(parts[2]) && parts[3] === 'messages' && method === 'POST') return `/support/tickets/${parts[2]}/messages`;
  if (parts.length === 4 && parts[0] === 'support' && parts[1] === 'tickets' && uuid.test(parts[2]) && parts[3] === 'attachments' && method === 'POST') return `/support/tickets/${parts[2]}/attachments`;
  if (parts.length === 6 && parts[0] === 'support' && parts[1] === 'tickets' && uuid.test(parts[2]) && parts[3] === 'attachments' && uuid.test(parts[4]) && parts[5] === 'upload-complete' && method === 'POST') return `/support/tickets/${parts[2]}/attachments/${parts[4]}/upload-complete`;
  if (parts.length === 2 && parts[0] === 'campaigns' && uuid.test(parts[1]) && method === 'PUT') return `/campaigns/${parts[1]}`;
  if (parts.length === 3 && parts[0] === 'campaigns' && uuid.test(parts[1]) && ['creatives','targeting'].includes(parts[2]) && method === 'POST') return `/campaigns/${parts[1]}/${parts[2]}`;
  if (parts.length === 3 && parts[0] === 'campaigns' && uuid.test(parts[1]) && ['submit','duplicate'].includes(parts[2]) && method === 'POST') return `/campaigns/${parts[1]}/${parts[2]}`;
  if (parts.length === 2 && parts[0] === 'privacy' && parts[1] === 'export' && method === 'GET') return '/privacy/export';
  if (parts.length === 2 && parts[0] === 'privacy' && parts[1] === 'requests' && method === 'GET') return '/privacy/requests';
  if (parts.length === 2 && parts[0] === 'privacy' && parts[1] === 'consents' && ['GET','POST'].includes(method)) return '/privacy/consents';
  if (parts.length === 2 && parts[0] === 'account' && parts[1] === 'sessions' && ['GET','DELETE'].includes(method)) return '/auth/sessions';
  if (parts.length === 3 && parts[0] === 'account' && parts[1] === 'sessions' && uuid.test(parts[2]) && method === 'DELETE') return `/auth/sessions/${parts[2]}`;
  if (parts.length === 2 && parts[0] === 'privacy' && parts[1] === 'deletion-requests' && method === 'POST') return '/privacy/deletion-requests';
  if (parts.length === 3 && parts[0] === 'privacy' && parts[1] === 'deletion-requests' && uuid.test(parts[2]) && method === 'DELETE') return `/privacy/deletion-requests/${parts[2]}`;
  return null;
}
