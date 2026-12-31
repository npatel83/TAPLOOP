'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';

export default function MerchantLoginPage() {
  const router = useRouter();
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  async function submit(event: React.FormEvent) {
    event.preventDefault(); setBusy(true); setError('');
    try {
      const response = await fetch('/api/merchant/login', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ username, password }) });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || 'Login failed.');
      router.push(`/merchant/${data.businessId}`);
    } catch (err) { setError(err instanceof Error ? err.message : 'Login failed.'); }
    finally { setBusy(false); }
  }

  return <main className="flex min-h-screen items-center justify-center bg-slate-950 px-4 text-white">
    <form onSubmit={submit} className="w-full max-w-sm space-y-4 rounded-2xl border border-white/10 bg-white/[0.05] p-7">
      <Link href="/" className="text-sm text-emerald-300">← TapLoop home</Link>
      <h1 className="text-2xl font-black">Merchant login</h1>
      <p className="text-sm text-slate-400">Sign in to manage your loyalty offers and rewards.</p>
      <input required autoComplete="username" value={username} onChange={e => setUsername(e.target.value)} placeholder="Username" className="w-full rounded-xl border border-white/15 bg-slate-900 px-4 py-3" />
      <input required type="password" autoComplete="current-password" value={password} onChange={e => setPassword(e.target.value)} placeholder="Password" className="w-full rounded-xl border border-white/15 bg-slate-900 px-4 py-3" />
      {error && <p role="alert" className="text-sm text-rose-300">{error}</p>}
      <button disabled={busy} className="w-full rounded-xl bg-emerald-400 py-3 font-bold text-slate-950 disabled:opacity-60">{busy ? 'Signing in…' : 'Sign in'}</button>
    </form>
  </main>;
}
