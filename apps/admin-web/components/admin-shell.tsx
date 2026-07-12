'use client';
import Link from 'next/link';
import { adminNavigation } from '../lib/navigation';
export function AdminShell({ children, active }: { children: React.ReactNode; active: string }) { return <main className="app-shell"><aside><div className="brand"><span>DA</span> RidesAds</div><nav aria-label="Administrator navigation">{adminNavigation.map(item => <Link key={item.href} href={item.href} className={item.href === active ? 'active' : undefined}>{item.label}</Link>)}</nav><div className="account"><small>Administrator<br/>Review actions are audited</small></div></aside><section>{children}</section></main>; }
