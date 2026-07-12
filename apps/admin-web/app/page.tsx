'use client';
import { useQuery } from '@tanstack/react-query';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect } from 'react';
import { adminNavigation } from '../lib/navigation';

type Overview = { generatedAt: string; reviewQueues: { driversPending: number; campaignsPending: number; flaggedSessions: number; openFraudFlags: number; openTickets: number }; platform: { devicesOnline: number; devicesTotal: number; deviceOnlineRate: number; qualifiedImpressions: number }; metricsAreEstimates: boolean };
type QueueItem = { id: string; status?: string; riskScore?: number; name?: string; driver?: { user?: { email?: string } }; advertiser?: { name?: string }; workSession?: { driver?: { user?: { email?: string } } } };
type Dashboard = { overview: Overview; drivers: QueueItem[]; campaigns: QueueItem[]; sessions: QueueItem[]; fraudFlags: QueueItem[] };
async function loadDashboard(): Promise<Dashboard> { const response = await fetch('/api/dashboard', { cache: 'no-store' }); if (response.status === 401) throw new Error('AUTHENTICATION_REQUIRED'); if (!response.ok) throw new Error('DASHBOARD_UNAVAILABLE'); return response.json(); }

export default function Page() {
  const router = useRouter();
  const dashboard = useQuery({ queryKey: ['admin-dashboard'], queryFn: loadDashboard, refetchInterval: 30_000 });
  useEffect(() => { if (dashboard.error?.message === 'AUTHENTICATION_REQUIRED') router.replace('/login'); }, [dashboard.error, router]);
  if (dashboard.isPending || dashboard.error?.message === 'AUTHENTICATION_REQUIRED') return <Status title="Loading operations…" detail="Verifying administrator access."/>;
  if (dashboard.isError) return <Status title="Operations data is unavailable" detail="Check the API and database, then retry." action={<button onClick={() => dashboard.refetch()}>Try again</button>}/>;
  const data = dashboard.data;
  const metrics = [['Drivers pending', data.overview.reviewQueues.driversPending], ['Campaigns pending', data.overview.reviewQueues.campaignsPending], ['Flagged sessions', data.overview.reviewQueues.flaggedSessions], ['Open fraud flags', data.overview.reviewQueues.openFraudFlags]];
  const priorities = [...data.drivers.slice(0,2).map(item => ({ id: item.id, label: `Driver · ${item.driver?.user?.email ?? item.id}`, tone: 'blue' })), ...data.campaigns.slice(0,2).map(item => ({ id: item.id, label: `Campaign · ${item.name ?? item.advertiser?.name ?? item.id}`, tone: 'blue' })), ...data.fraudFlags.slice(0,2).map(item => ({ id: item.id, label: `Fraud flag · risk ${item.riskScore ?? 0}`, tone: 'danger' }))];
  async function logout() { await fetch('/api/session/logout', { method: 'POST' }); router.replace('/login'); router.refresh(); }
  return <main className="app-shell"><aside><div className="brand"><span>DA</span> RidesAds</div><nav aria-label="Administrator navigation">{adminNavigation.map(item => <Link key={item.href} href={item.href} className={item.href === '/' ? 'active' : undefined}>{item.label}</Link>)}</nav><div className="account"><small>Administrator<br/>Chicago operations</small><button className="text-button" onClick={logout}>Sign out</button></div></aside><section><header><div><p className="eyebrow">PLATFORM CONTROL</p><h1>Operations overview</h1><p>Live review queues with automatic 30-second refresh.</p></div><button>Open review queue</button></header><div className="metrics">{metrics.map(([label,value]) => <article key={label}><label>{label}</label><strong>{value}</strong><em>{data.overview.metricsAreEstimates ? 'Operational estimate' : 'Current count'}</em></article>)}</div><div className="grid"><article className="panel"><h2>Priority reviews</h2>{priorities.length ? <ul>{priorities.map(item => <li key={`${item.label}-${item.id}`}><span className={`dot ${item.tone}`}/>{item.label}</li>)}</ul> : <div className="empty"><h3>Queues are clear</h3><p>No driver, campaign, or fraud reviews currently need attention.</p></div>}</article><article className="panel"><h2>System snapshot</h2><ul><li><span className="dot green"/>API and database available</li><li><span className={data.overview.platform.deviceOnlineRate >= .8 ? 'dot green' : 'dot blue'}/>{data.overview.platform.devicesOnline} of {data.overview.platform.devicesTotal} displays online</li><li><span className="dot blue"/>{data.overview.platform.qualifiedImpressions.toLocaleString()} qualified impressions</li><li><span className="dot blue"/>{data.overview.reviewQueues.openTickets} open support tickets</li></ul></article></div></section></main>;
}
function Status({ title, detail, action }: { title: string; detail: string; action?: React.ReactNode }) { return <main className="centered"><div className="status-card"><div className="brand"><span>DA</span> RidesAds</div><h1>{title}</h1><p>{detail}</p>{action}</div></main>; }
