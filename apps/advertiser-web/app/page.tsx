'use client';

import { useQuery } from '@tanstack/react-query';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect } from 'react';
import { advertiserNavigation } from '../lib/navigation';

type Campaign = { id: string; name: string; status: string; budgetCents?: number | string; updatedAt: string };
type Advertiser = { name: string; legalName: string; members: Array<{ role: string; user: { email: string } }>; campaigns: Campaign[] };

async function loadDashboard(): Promise<{ advertiser: Advertiser | null }> {
  const response = await fetch('/api/dashboard', { cache: 'no-store' });
  if (response.status === 401) throw new Error('AUTHENTICATION_REQUIRED');
  if (!response.ok) throw new Error('DASHBOARD_UNAVAILABLE');
  return response.json();
}

export default function Page() {
  const router = useRouter();
  const dashboard = useQuery({ queryKey: ['advertiser-dashboard'], queryFn: loadDashboard });
  useEffect(() => { if (dashboard.error?.message === 'AUTHENTICATION_REQUIRED') router.replace('/login'); }, [dashboard.error, router]);

  if (dashboard.isPending || dashboard.error?.message === 'AUTHENTICATION_REQUIRED') return <StatusPage title="Loading your workspace…" detail="Checking your secure session." />;
  if (dashboard.isError) return <StatusPage title="We couldn’t load your workspace" detail="The API may be unavailable." action={<button onClick={() => dashboard.refetch()}>Try again</button>} />;
  if (!dashboard.data.advertiser) return <StatusPage title="Finish your business profile" detail="Your account is secure, but no advertiser organization is attached yet." action={<button>Set up business profile</button>} />;

  const advertiser = dashboard.data.advertiser;
  const campaigns = advertiser.campaigns ?? [];
  const active = campaigns.filter(campaign => campaign.status === 'ACTIVE').length;
  const totalBudget = campaigns.reduce((sum, campaign) => sum + Number(campaign.budgetCents ?? 0), 0);
  const metrics = [['Campaigns', String(campaigns.length)], ['Active', String(active)], ['Team members', String(advertiser.members.length)], ['Total budget', formatCurrency(totalBudget)]];

  async function logout() {
    await fetch('/api/session/logout', { method: 'POST' });
    router.replace('/login');
    router.refresh();
  }

  return <main className="app-shell"><aside><div className="brand"><span>DA</span> RidesAds</div><nav aria-label="Advertiser navigation">{advertiserNavigation.map(item => <Link key={item.href} href={item.href} className={item.href === '/' ? 'active' : undefined}>{item.label}</Link>)}</nav><div className="account"><small>{advertiser.name}<br/>{advertiser.members[0]?.user.email}</small><button className="text-button" onClick={logout}>Sign out</button></div></aside><section><header><div><p className="eyebrow">ADVERTISER WORKSPACE</p><h1>Campaign performance</h1><p>Live campaign data for {advertiser.legalName || advertiser.name}.</p></div><button>+ New campaign</button></header><div className="metrics">{metrics.map(([label,value]) => <article key={label}><label>{label}</label><strong>{value}</strong><em>Current workspace</em></article>)}</div><div className="grid"><article className="panel"><div className="row"><div><h2>Recent campaigns</h2><p>Status and latest update</p></div></div>{campaigns.length ? <ul>{campaigns.slice(0,5).map(campaign => <li key={campaign.id}><span className={`dot ${campaign.status === 'ACTIVE' ? 'green' : 'blue'}`}/><strong>{campaign.name}</strong> · {friendlyStatus(campaign.status)}</li>)}</ul> : <div className="empty"><h3>No campaigns yet</h3><p>Create your first campaign to begin the approval process.</p><button>Create campaign</button></div>}</article><article className="panel"><h2>Workspace health</h2><ul><li><span className="dot green"/>Secure session active</li><li><span className="dot green"/>API connected</li><li><span className="dot blue"/>{campaigns.length} campaign records</li></ul></article></div></section></main>;
}

function StatusPage({ title, detail, action }: { title: string; detail: string; action?: React.ReactNode }) { return <main className="centered"><div className="status-card"><div className="brand"><span>DA</span> RidesAds</div><h1>{title}</h1><p>{detail}</p>{action}</div></main>; }
function formatCurrency(cents: number) { return new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 }).format(cents / 100); }
function friendlyStatus(status: string) { return status.toLowerCase().replaceAll('_', ' ').replace(/^./, letter => letter.toUpperCase()); }
