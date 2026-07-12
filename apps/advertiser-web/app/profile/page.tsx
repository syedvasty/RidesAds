'use client';
import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { advertiserNavigation } from '../../lib/navigation';

const schema = z.object({ name: z.string().min(2).max(120), legalName: z.string().max(160).optional(), website: z.union([z.literal(''), z.string().url('Enter a complete URL including https://')]).optional() });
type Values = z.infer<typeof schema>;
type Profile = Values & { members?: Array<{ role: string; user: { email: string } }> };
async function requestProfile(method = 'GET', body?: Values) { const response = await fetch('/api/advertiser/profile', { method, headers: body ? { 'content-type': 'application/json' } : undefined, body: body ? JSON.stringify(body) : undefined }); if (response.status === 401) throw new Error('AUTHENTICATION_REQUIRED'); const payload = await response.json(); if (!response.ok) throw new Error(payload.message ?? 'Unable to save profile'); return payload as Profile | null; }

export default function ProfilePage() {
  const router = useRouter(); const queryClient = useQueryClient();
  const profile = useQuery({ queryKey: ['advertiser-profile'], queryFn: () => requestProfile() });
  const form = useForm<Values>({ resolver: zodResolver(schema), defaultValues: { name: '', legalName: '', website: '' } });
  useEffect(() => { if (profile.error?.message === 'AUTHENTICATION_REQUIRED') router.replace('/login'); if (profile.data) form.reset({ name: profile.data.name, legalName: profile.data.legalName ?? '', website: profile.data.website ?? '' }); }, [profile.data, profile.error, form, router]);
  const save = useMutation({ mutationFn: (values: Values) => requestProfile('PUT', values), onSuccess: data => { queryClient.setQueryData(['advertiser-profile'], data); queryClient.invalidateQueries({ queryKey: ['advertiser-dashboard'] }); } });
  if (profile.isPending) return <Status text="Loading business profile…"/>;
  if (profile.isError && profile.error.message !== 'AUTHENTICATION_REQUIRED') return <Status text="Business profile is unavailable." action={<button onClick={() => profile.refetch()}>Try again</button>}/>;
  return <Shell active="/profile"><header><div><p className="eyebrow">BUSINESS ONBOARDING</p><h1>{profile.data ? 'Business profile' : 'Set up your business'}</h1><p>This identity appears on campaigns, billing, and review records.</p></div></header><article className="panel form-panel"><form onSubmit={form.handleSubmit(values => save.mutate(values))} noValidate><label htmlFor="name">Display name</label><input id="name" {...form.register('name')} aria-invalid={Boolean(form.formState.errors.name)}/>{form.formState.errors.name && <p className="field-error" role="alert">{form.formState.errors.name.message}</p>}<label htmlFor="legalName">Legal business name</label><input id="legalName" {...form.register('legalName')} aria-invalid={Boolean(form.formState.errors.legalName)}/><label htmlFor="website">Website</label><input id="website" type="url" placeholder="https://example.com" {...form.register('website')} aria-invalid={Boolean(form.formState.errors.website)}/>{form.formState.errors.website && <p className="field-error" role="alert">{form.formState.errors.website.message}</p>}{save.isError && <div className="form-error" role="alert">{save.error.message}</div>}{save.isSuccess && <div className="success-message" role="status">Business profile saved.</div>}<button disabled={save.isPending}>{save.isPending ? 'Saving…' : 'Save business profile'}</button></form></article></Shell>;
}
function Shell({ children, active }: { children: React.ReactNode; active: string }) { return <main className="app-shell"><aside><div className="brand"><span>DA</span> RidesAds</div><nav aria-label="Advertiser navigation">{advertiserNavigation.map(item => <Link key={item.href} href={item.href} className={item.href === active ? 'active' : undefined}>{item.label}</Link>)}<Link href="/profile" className={active === '/profile' ? 'active' : undefined}>Business profile</Link></nav></aside><section>{children}</section></main>; }
function Status({ text, action }: { text: string; action?: React.ReactNode }) { return <main className="centered"><div className="status-card"><h1>{text}</h1>{action}</div></main>; }
