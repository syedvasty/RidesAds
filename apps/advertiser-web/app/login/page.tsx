'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { z } from 'zod';

const schema = z.object({ email: z.string().email('Enter a valid email address'), password: z.string().min(1, 'Enter your password') });
type LoginValues = z.infer<typeof schema>;

export default function LoginPage() {
  const router = useRouter();
  const [serverError, setServerError] = useState('');
  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm<LoginValues>({ resolver: zodResolver(schema), defaultValues: { email: '', password: '' } });

  async function submit(values: LoginValues) {
    setServerError('');
    const response = await fetch('/api/session/login', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(values) });
    if (!response.ok) {
      const body = await response.json().catch(() => ({ message: 'Unable to sign in' }));
      setServerError(body.message);
      return;
    }
    router.replace('/');
    router.refresh();
  }

  return <main className="login-page"><section className="login-card" aria-labelledby="login-title"><div className="brand"><span>DA</span> RidesAds</div><p className="eyebrow">ADVERTISER PORTAL</p><h1 id="login-title">Welcome back</h1><p>Sign in to manage campaigns and reporting.</p><form onSubmit={handleSubmit(submit)} noValidate><label htmlFor="email">Email address</label><input id="email" type="email" autoComplete="username" aria-invalid={Boolean(errors.email)} {...register('email')}/>{errors.email && <p className="field-error" role="alert">{errors.email.message}</p>}<label htmlFor="password">Password</label><input id="password" type="password" autoComplete="current-password" aria-invalid={Boolean(errors.password)} {...register('password')}/>{errors.password && <p className="field-error" role="alert">{errors.password.message}</p>}{serverError && <div className="form-error" role="alert">{serverError}</div>}<button type="submit" disabled={isSubmitting}>{isSubmitting ? 'Signing in…' : 'Sign in'}</button></form><p className="demo-note">Local demo: advertiser@ridesads.local</p></section></main>;
}
