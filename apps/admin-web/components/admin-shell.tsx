'use client';
import Link from 'next/link';
import { useEffect,useState } from 'react';
import { adminNavigation } from '../lib/navigation';
function Connectivity(){const[online,setOnline]=useState(true);useEffect(()=>{const update=()=>setOnline(navigator.onLine);update();addEventListener('online',update);addEventListener('offline',update);return()=>{removeEventListener('online',update);removeEventListener('offline',update)}},[]);return online?null:<div className="offline-banner" role="status">You are offline. Review data may be stale and actions are paused.</div>}
export function AdminShell({ children, active }: { children: React.ReactNode; active: string }) { return <main className="app-shell"><aside><div className="brand"><span>RA</span> RidesAds</div><nav aria-label="Administrator navigation">{adminNavigation.map(item => <Link key={item.href} href={item.href} className={item.href === active ? 'active' : undefined}>{item.label}</Link>)}</nav><div className="account"><small>Administrator<br/>Review actions are audited</small></div></aside><section><Connectivity/>{children}</section></main>; }
