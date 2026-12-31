'use client';

import { useEffect, useState, useCallback, use } from 'react';\nimport { useRouter } from 'next/navigation';
import { Users, Repeat, Gift, Zap, Printer, CheckCircle2, Plus, Loader2, BellRing } from 'lucide-react';
import PrintTentCardModal from '@/components/PrintTentCardModal';

interface MerchantData {
  business: {
    id: string;
    name: string;
    happyHourMultiplier: number;\n    pointsPerVisit: number;\n    mysteryEnabled: boolean;\n    mysteryRewards: Array<{label:string;weight:number;points:number}> | null;
    googleReviewUrl: string | null;
    nfcTags: Array<{ tagCode: string }>;
    offers: Array<{ id: string; title: string; pointsRequired: number; isActive: boolean }>;
  };
  kpis: { totalMembers: number; totalRepeatVisits: number; activeOffers: number };
  pendingRedemptions: Array<{
    id: string;
    code: string;
    pointsCost: number;
    offer: { title: string };
    membership: { customer: { phone: string } };
  }>;
}

export default function MerchantDashboard({ params }: { params: Promise<{ businessId: string }> }) {
  const { businessId } = use(params);\n  const router = useRouter();
  const [data, setData] = useState<MerchantData | null>(null);
  const [pin, setPin] = useState('1234');
  const [newOfferTitle, setNewOfferTitle] = useState('');
  const [newOfferPoints, setNewOfferPoints] = useState('40');
  const [reviewUrl, setReviewUrl] = useState('');
  const [printOpen, setPrintOpen] = useState(false);
  const [loading, setLoading] = useState(true);

  const fetchData = useCallback(async () => {
    const res = await fetch(`/api/merchant/${businessId}`);
    if (res.status === 401) { router.push('/merchant-login'); setLoading(false); return; }\n    if (res.ok) {
      const json: MerchantData = await res.json();
      setData(json);
      setReviewUrl((prev) => prev || json.business.googleReviewUrl || '');
    }
    setLoading(false);
  }, [businessId, router]);

  useEffect(() => {
    fetchData();
    const interval = setInterval(fetchData, 5000);
    return () => clearInterval(interval);
  }, [fetchData]);

  const handleApprove = async (requestId: string) => {
    const res = await fetch('/api/redeem/approve', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ requestId, pin }),
    });
    const json = await res.json();
    if (!res.ok) return alert(json.error);
    fetchData();
  };

  const toggleHappyHour = async () => {
    if (!data) return;
    const next = data.business.happyHourMultiplier === 2 ? 1 : 2;
    await fetch(`/api/merchant/${businessId}/settings`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ happyHourMultiplier: next }),
    });
    fetchData();
  };

  const savePoints = async (value: number) => {\n    await fetch(\`/api/merchant/\${businessId}/settings\`, { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ pointsPerVisit: value }) });\n    fetchData();\n  };\n\n  const toggleMystery = async () => {\n    if (!data) return;\n    await fetch(\`/api/merchant/\${businessId}/settings\`, { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ mysteryEnabled: !data.business.mysteryEnabled }) });\n    fetchData();\n  };\n\n  const saveReviewUrl = async () => {
    await fetch(`/api/merchant/${businessId}/settings`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ googleReviewUrl: reviewUrl }),
    });
    fetchData();
  };

  const handleAddOffer = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newOfferTitle.trim()) return;
    await fetch(`/api/merchant/${businessId}/offers`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ title: newOfferTitle, pointsRequired: Number(newOfferPoints) }),
    });
    setNewOfferTitle('');
    fetchData();
  };

  const toggleOffer = async (offerId: string, current: boolean) => {
    await fetch(`/api/merchant/${businessId}/offers`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ offerId, isActive: !current }),
    });
    fetchData();
  };

  if (loading || !data) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50 text-slate-900">
        <Loader2 className="h-8 w-8 animate-spin text-emerald-600" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      <header className="bg-slate-900 text-white">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-4 py-5">
          <div>
            <p className="text-xs font-bold uppercase tracking-widest text-emerald-400">Merchant Counter Console</p>
            <h1 className="text-2xl font-black">{data.business.name}</h1>
          </div>
          <div className="flex items-center gap-3">
            <input
              type="password"
              value={pin}
              onChange={(e) => setPin(e.target.value)}
              className="w-20 rounded-lg border border-white/20 bg-slate-800 px-3 py-2 text-center text-sm font-bold text-white"
            />
            <button
              onClick={() => setPrintOpen(true)}
              className="flex items-center gap-2 rounded-lg bg-emerald-500 px-4 py-2 text-sm font-bold text-slate-950"
            >
              <Printer className="h-4 w-4" /> Print A5 Tent Card
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl space-y-6 px-4 py-8">
        {data.pendingRedemptions.map((req) => (
          <div
            key={req.id}
            className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border-2 border-emerald-500 bg-emerald-50 p-5 animate-pulse-slow"
          >
            <div className="flex items-center gap-3">
              <div className="flex h-11 w-11 items-center justify-center rounded-full bg-emerald-600 text-white">
                <BellRing className="h-5 w-5" />
              </div>
              <div>
                <p className="text-xs font-bold uppercase text-emerald-700">Live Redemption • Code #{req.code}</p>
                <p className="text-lg font-black text-slate-900">
                  {req.offer.title} ({req.pointsCost} pts) — +91 {req.membership.customer.phone}
                </p>
              </div>
            </div>
            <button
              onClick={() => handleApprove(req.id)}
              className="flex items-center gap-2 rounded-xl bg-emerald-600 px-5 py-3 text-sm font-bold text-white"
            >
              <CheckCircle2 className="h-4 w-4" /> Approve & Deduct
            </button>
          </div>
        ))}

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div className="rounded-2xl border border-slate-200 bg-white p-5">
            <Users className="h-5 w-5 text-slate-400" />
            <p className="mt-3 text-xs font-semibold uppercase text-slate-500">Loyalty Members</p>
            <p className="text-3xl font-black">{data.kpis.totalMembers}</p>
          </div>
          <div className="rounded-2xl border border-slate-200 bg-white p-5">
            <Repeat className="h-5 w-5 text-slate-400" />
            <p className="mt-3 text-xs font-semibold uppercase text-slate-500">Repeat Visits</p>
            <p className="text-3xl font-black">{data.kpis.totalRepeatVisits}</p>
          </div>
          <div className="rounded-2xl border border-slate-200 bg-white p-5">
            <Gift className="h-5 w-5 text-slate-400" />
            <p className="mt-3 text-xs font-semibold uppercase text-slate-500">Active Rewards</p>
            <p className="text-3xl font-black">{data.kpis.activeOffers}</p>
          </div>
          <div className="rounded-2xl border border-slate-200 bg-white p-5 flex flex-col justify-between">
            <div className="flex items-center justify-between">
              <Zap className="h-5 w-5 text-amber-500" />
              <span className="text-xs font-bold uppercase text-slate-500">Happy Hour</span>
            </div>
            <button
              onClick={toggleHappyHour}
              className={`mt-4 w-full rounded-xl py-2.5 text-sm font-bold ${
                data.business.happyHourMultiplier === 2 ? 'bg-amber-400 text-slate-950' : 'bg-slate-900 text-white'
              }`}
            >
              {data.business.happyHourMultiplier === 2 ? '2x Double Points ON' : 'Enable 2x Happy Hour'}
            </button>
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-6">
          <h2 className="text-lg font-bold">Google Review Booster</h2>
          <div className="mt-3 flex flex-wrap gap-3">
            <input
              type="url"
              value={reviewUrl}
              onChange={(e) => setReviewUrl(e.target.value)}
              placeholder="https://maps.google.com/?q=..."
              className="flex-1 rounded-xl border border-slate-300 px-4 py-2.5 text-sm"
            />
            <button onClick={saveReviewUrl} className="rounded-xl bg-slate-900 px-5 py-2.5 text-sm font-bold text-white">
              Save Link
            </button>
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-6">
          <h2 className="text-lg font-bold">Offer Manager</h2>
          <form onSubmit={handleAddOffer} className="mt-4 flex flex-wrap gap-3">
            <input
              type="text"
              required
              value={newOfferTitle}
              onChange={(e) => setNewOfferTitle(e.target.value)}
              placeholder="e.g. Free Cold Coffee"
              className="flex-1 rounded-xl border border-slate-300 px-4 py-2.5 text-sm"
            />
            <input
              type="number"
              required
              min={10}
              value={newOfferPoints}
              onChange={(e) => setNewOfferPoints(e.target.value)}
              className="w-28 rounded-xl border border-slate-300 px-4 py-2.5 text-sm"
            />
            <button type="submit" className="flex items-center gap-1.5 rounded-xl bg-emerald-600 px-5 py-2.5 text-sm font-bold text-white">
              <Plus className="h-4 w-4" /> Add Offer
            </button>
          </form>
          <div className="mt-5 divide-y divide-slate-100">
            {data.business.offers.map((offer) => (
              <div key={offer.id} className="flex items-center justify-between py-3">
                <div>
                  <p className="font-semibold">{offer.title}</p>
                  <p className="text-xs text-slate-500">{offer.pointsRequired} pts required</p>
                </div>
                <button
                  onClick={() => toggleOffer(offer.id, offer.isActive)}
                  className={`rounded-lg px-3 py-1.5 text-xs font-bold ${
                    offer.isActive ? 'bg-emerald-100 text-emerald-800' : 'bg-slate-200 text-slate-600'
                  }`}
                >
                  {offer.isActive ? 'Active' : 'Paused'}
                </button>
              </div>
            ))}
          </div>
        </div>
      </main>

      <PrintTentCardModal
        isOpen={printOpen}
        onClose={() => setPrintOpen(false)}
        businessName={data.business.name}
        tagCode={data.business.nfcTags[0]?.tagCode || 'pilot_001'}
        offers={data.business.offers.filter((o) => o.isActive)}
      />
    </div>
  );
}
