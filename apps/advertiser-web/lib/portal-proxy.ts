const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export function upstreamPath(parts: string[], method: string) {
  if (parts.length === 1 && parts[0] === 'profile' && ['GET','PUT'].includes(method)) return '/advertisers/me';
  if (parts.length === 1 && parts[0] === 'campaigns' && ['GET','POST'].includes(method)) return '/campaigns';
  if (parts.length === 1 && parts[0] === 'creatives' && method === 'POST') return '/campaigns/creatives';
  if (parts.length === 1 && parts[0] === 'geofences' && method === 'GET') return '/geofences';
  if (parts.length === 2 && parts[0] === 'campaigns' && uuid.test(parts[1]) && method === 'PUT') return `/campaigns/${parts[1]}`;
  if (parts.length === 3 && parts[0] === 'campaigns' && uuid.test(parts[1]) && ['creatives','targeting'].includes(parts[2]) && method === 'POST') return `/campaigns/${parts[1]}/${parts[2]}`;
  if (parts.length === 3 && parts[0] === 'campaigns' && uuid.test(parts[1]) && ['submit','duplicate'].includes(parts[2]) && method === 'POST') return `/campaigns/${parts[1]}/${parts[2]}`;
  return null;
}
