const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
export function reviewUpstreamPath(parts: string[], method: string) {
  if (parts.length === 1 && parts[0] === 'drivers' && method === 'GET') return '/admin/driver-verifications';
  if (parts.length === 3 && parts[0] === 'drivers' && uuid.test(parts[1]) && parts[2] === 'review' && method === 'POST') return `/admin/driver-verifications/${parts[1]}/review`;
  if (parts.length === 1 && parts[0] === 'campaigns' && method === 'GET') return '/admin/campaigns';
  if (parts.length === 3 && parts[0] === 'campaigns' && uuid.test(parts[1]) && parts[2] === 'review' && method === 'POST') return `/admin/campaigns/${parts[1]}/review`;
  if (parts.length === 3 && parts[0] === 'creatives' && uuid.test(parts[1]) && parts[2] === 'review' && method === 'POST') return `/admin/creatives/${parts[1]}/review`;
  if (parts.length === 1 && parts[0] === 'sessions' && method === 'GET') return '/admin/passenger-sessions/flagged';
  if (parts.length === 3 && parts[0] === 'sessions' && uuid.test(parts[1]) && parts[2] === 'review' && method === 'POST') return `/admin/passenger-sessions/${parts[1]}/review`;
  if (parts.length === 2 && parts[0] === 'fraud' && ['flags','rules'].includes(parts[1]) && method === 'GET') return `/admin/fraud/${parts[1]}`;
  if (parts.length === 4 && parts[0] === 'fraud' && parts[1] === 'flags' && uuid.test(parts[2]) && parts[3] === 'review' && method === 'POST') return `/admin/fraud/flags/${parts[2]}/review`;
  if (parts.length === 3 && parts[0] === 'fraud' && parts[1] === 'rules' && /^[A-Z0-9_:-]{1,80}$/.test(parts[2]) && method === 'PATCH') return `/admin/fraud/rules/${encodeURIComponent(parts[2])}`;
  return null;
}
