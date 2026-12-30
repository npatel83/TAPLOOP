'use client';

import { useState, useCallback } from 'react';
import Link from 'next/link';
import { MapPin, Copy, ExternalLink, Lock, PlusCircle } from 'lucide-react';
import { Category, SubscriptionStatus } from '@prisma/client';

interface Shop {
  id: string;
  name: string;
  category: Category;
  subscriptionStatus: SubscriptionStatus;
  whatsappQuotaUsed: number;
  whatsappQuotaLimit: number;
  nfcTags: Array<{ tagCode: string }>;
  _count: { memberships: number; offers: number };
}

export default function AdminPage() {
  const [secret, setSecret] = useState('');
  const [authed, setAuthed] = useState(false);
  const [shops, setShops] = useState<Shop[]>([]);
  const [name, setName] = useState('');
  const [category, setCategory] = useState<Category>('CAFE');
  const [tagCode, setTagCode] = useState('tag_002');
  const [lat, setLat] = useState('23.1886');
  const [lng, setLng] = useState('72.6289');
  const [googleReviewUrl, setGoogleReviewUrl] = useState('');

  const loadShops = useCallback(async (key: string) => {
    const res = await fetch('/api/admin/businesses', { headers: { 'x-admin-secret': key } });
    if (res.ok) {
      const json = await res.json();
      setShops(json.businesses || []);
      setAuthed(true);
    } else {
      alert('Invalid ADMIN_SECRET_KEY');
    }
  }, []);

  const captureGps = () => {
    if (!navigator.geolocation) return alert('Geolocation not supported.');
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setLat(pos.coords.latitude.toFixed(6));
        setLng(pos.coords.longitude.toFixed(6));
      },
      () => alert('Could not capture GPS.')
    );
  };

  const handleOnboard = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch('/api/admin/businesses', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-admin-secret': secret },
      body: JSON.stringify({ name, category, tagCode, lat: Number(lat), lng: Number(lng), googleReviewUrl }),
    });
    const json = await res.json();
    if (!res.ok) return alert(json.error);
    setName('');
    setTagCode(`tag_00${shops.length + 3}`);
    loadShops(secret);
  };

  const toggleStatus = async (shop: Shop) => {
    const next: SubscriptionStatus = shop.subscriptionStatus === 'ACTIVE' ? 'EXPIRED' : 'ACTIVE';
    await fetch('/api/admin/businesses', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json', 'x-admin-secret': secret },
      body: JSON.stringify({ businessId: shop.id, subscriptionStatus: next }),
    });
    loadShops(secret);
  };

  if (!authed) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50 p-4 text-slate-900">
        <div className="w-full max-w-sm rounded-2xl border border-slate-200 bg-white p-6">
          <Lock className="mx-auto h-8 w-8 text-slate-700" />
          <h1 className="mt-3 text-center text-xl font-black">TapLoop Field Admin</h1>
          <input
            type="password"
            value={secret}
            onChange={(e) => setSecret(e.target.value)}
            placeholder="Enter ADMIN_SECRET_KEY"
            className="mt-5 w-full rounded-xl border border-slate-300 px-4 py-3 text-sm"
          />
          <button
            onClick={() => loadShops(secret)}
            className="mt-3 w-full rounded-xl bg-slate-900 py-3 text-sm font-bold text-white"
          >
            Unlock Console
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 px-4 py-8 text-slate-900">
      <div className="mx-auto max-w-5xl space-y-6">
        <h1 className="text-2xl font-black">Field Super-Admin Onboarding</h1>
        <form onSubmit={handleOnboard} className="rounded-2xl border border-slate-200 bg-white p-6 space-y-4">
          <h2 className="flex items-center gap-2 text-lg font-bold">
            <PlusCircle className="h-5 w-5 text-emerald-600" /> Onboard New Business
          </h2>
          <div className="grid gap-4 sm:grid-cols-2">
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Shop Name"
              className="rounded-xl border border-slate-300 px-4 py-2.5 text-sm"
            />
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value as Category)}
              className="rounded-xl border border-slate-300 px-4 py-2.5 text-sm"
            >
              <option value="CAFE">Cafe</option>
              <option value="SALON">Salon</option>
              <option value="GYM">Gym</option>
              <option value="RESTAURANT">Restaurant</option>
            </select>
            <input
              type="text"
              required
              value={tagCode}
              onChange={(e) => setTagCode(e.target.value)}
              placeholder="Tag Code"
              className="rounded-xl border border-slate-300 px-4 py-2.5 text-sm"
            />
            <input
              type="url"
              value={googleReviewUrl}
              onChange={(e) => setGoogleReviewUrl(e.target.value)}
              placeholder="Google Review URL (optional)"
              className="rounded-xl border border-slate-300 px-4 py-2.5 text-sm"
            />
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <input type="text" value={lat} onChange={(e) => setLat(e.target.value)} className="w-36 rounded-xl border border-slate-300 px-3 py-2 text-sm" />
            <input type="text" value={lng} onChange={(e) => setLng(e.target.value)} className="w-36 rounded-xl border border-slate-300 px-3 py-2 text-sm" />
            <button type="button" onClick={captureGps} className="flex items-center gap-1.5 rounded-xl bg-slate-900 px-4 py-2 text-sm font-bold text-white">
              <MapPin className="h-4 w-4 text-emerald-400" /> Capture Shop GPS Here
            </button>
          </div>
          <button type="submit" className="w-full rounded-xl bg-emerald-600 py-3 text-sm font-bold text-white">
            Create Shop & Starter Offers
          </button>
        </form>

        <div className="space-y-3">
          {shops.map((shop) => {
            const code = shop.nfcTags[0]?.tagCode || '';
            const nfcUrl = typeof window !== 'undefined' ? `${window.location.origin}/t/${code}` : `/t/${code}`;
            return (
              <div key={shop.id} className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-5">
                <div>
                  <h3 className="font-bold">{shop.name} <span className="text-xs text-slate-500">({shop.category})</span></h3>
                  <p className="text-xs text-slate-500">
                    Members: {shop._count.memberships} • WhatsApp: {shop.whatsappQuotaUsed}/{shop.whatsappQuotaLimit}
                  </p>
                </div>
                <div className="flex flex-wrap gap-2">
                  <button
                    onClick={() => navigator.clipboard.writeText(nfcUrl)}
                    className="flex items-center gap-1 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold"
                  >
                    <Copy className="h-3.5 w-3.5" /> Copy NFC URL
                  </button>
                  <Link href={`/merchant/${shop.id}`} className="flex items-center gap-1 rounded-lg bg-slate-900 px-3 py-1.5 text-xs font-semibold text-white">
                    <ExternalLink className="h-3.5 w-3.5" /> Merchant Portal
                  </Link>
                  <button
                    onClick={() => toggleStatus(shop)}
                    className={`rounded-lg px-3 py-1.5 text-xs font-bold ${
                      shop.subscriptionStatus === 'ACTIVE' ? 'bg-emerald-100 text-emerald-800' : 'bg-rose-100 text-rose-800'
                    }`}
                  >
                    {shop.subscriptionStatus}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
