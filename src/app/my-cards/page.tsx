'use client';

import { useEffect, useState, useCallback } from 'react';
import Link from 'next/link';
import { Wallet, Loader2, Gift, X, ArrowLeft } from 'lucide-react';
import { CATEGORY_THEMES } from '@/lib/themes';
import { Category } from '@prisma/client';

interface Offer {
  id: string;
  title: string;
  pointsRequired: number;
}

interface Card {
  id: string;
  pointsBalance: number;
  totalVisits: number;
  business: { id: string; name: string; category: Category; offers: Offer[] };
}

export default function MyCardsPage() {
  const [loading, setLoading] = useState(true);
  const [cards, setCards] = useState<Card[]>([]);
  const [activeCode, setActiveCode] = useState<{ code: string; offerTitle: string } | null>(null);

  const loadWallet = useCallback(async () => {
    setLoading(true);
    const backupToken = typeof window !== 'undefined' ? window.localStorage.getItem('taploop_device_token') : null;
    try {
      const res = await fetch('/api/my-cards', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ deviceToken: backupToken }),
      });
      const json = await res.json();
      setCards(json.cards || []);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadWallet();
  }, [loadWallet]);

  const handleRedeem = async (offerId: string, offerTitle: string) => {
    const backupToken = window.localStorage.getItem('taploop_device_token');
    const res = await fetch('/api/redeem/request', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ offerId, deviceToken: backupToken }),
    });
    const json = await res.json();
    if (!res.ok) return alert(json.error);
    setActiveCode({ code: json.redemption.code, offerTitle });
  };

  return (
    <div className="min-h-screen bg-slate-950 px-4 py-8 text-slate-100">
      <div className="mx-auto max-w-md space-y-6">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-500/20 text-emerald-400">
              <Wallet className="h-5 w-5" />
            </div>
            <h1 className="text-xl font-black text-white">My Wallet</h1>
          </div>
          <Link href="/" className="flex items-center gap-1 text-xs font-semibold text-slate-400 hover:text-white">
            <ArrowLeft className="h-3.5 w-3.5" /> Home
          </Link>
        </div>

        {loading ? (
          <div className="flex justify-center py-20">
            <Loader2 className="h-8 w-8 animate-spin text-emerald-400" />
          </div>
        ) : cards.length === 0 ? (
          <div className="rounded-2xl border border-white/10 bg-white/[0.04] p-8 text-center">
            <p className="text-sm text-slate-300">No loyalty cards yet.</p>
            <Link
              href="/t/pilot_001"
              className="mt-4 inline-block rounded-xl bg-gradient-to-r from-emerald-400 to-teal-500 px-5 py-2.5 text-sm font-bold text-slate-950"
            >
              Try Demo Scan
            </Link>
          </div>
        ) : (
          <div className="space-y-5">
            {cards.map((card) => {
              const theme = CATEGORY_THEMES[card.business.category] || CATEGORY_THEMES.CAFE;
              return (
                <div
                  key={card.id}
                  className={`rounded-3xl border border-white/15 bg-gradient-to-br ${theme.gradient} p-5`}
                >
                  <div className="flex items-start justify-between">
                    <div>
                      <span className={`inline-block rounded-full border px-2.5 py-0.5 text-[10px] font-bold uppercase ${theme.badge}`}>
                        {theme.label}
                      </span>
                      <h2 className="mt-2 text-xl font-bold text-white">{card.business.name}</h2>
                    </div>
                    <div className="text-right">
                      <p className="text-3xl font-black text-white">{card.pointsBalance}</p>
                      <p className="text-[11px] font-semibold text-emerald-400">pts • {card.totalVisits} visits</p>
                    </div>
                  </div>
                  <div className="mt-5 space-y-2">
                    {card.business.offers.map((offer) => {
                      const unlocked = card.pointsBalance >= offer.pointsRequired;
                      return (
                        <div
                          key={offer.id}
                          className="flex items-center justify-between rounded-xl border border-white/10 bg-black/30 px-3.5 py-2.5"
                        >
                          <div className="flex items-center gap-2.5">
                            <Gift className={`h-4 w-4 ${unlocked ? 'text-emerald-400' : 'text-slate-500'}`} />
                            <div>
                              <p className="text-sm font-semibold text-white">{offer.title}</p>
                              <p className="text-[11px] text-slate-400">{offer.pointsRequired} pts</p>
                            </div>
                          </div>
                          {unlocked ? (
                            <button
                              onClick={() => handleRedeem(offer.id, offer.title)}
                              className="rounded-lg bg-emerald-400 px-3 py-1.5 text-xs font-bold text-slate-950"
                            >
                              Redeem
                            </button>
                          ) : (
                            <span className="text-[11px] text-slate-500">Locked</span>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {activeCode && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4">
          <div className="w-full max-w-xs rounded-3xl border border-emerald-400/40 bg-slate-900 p-6 text-center">
            <div className="flex justify-end">
              <button onClick={() => setActiveCode(null)} className="text-slate-400 hover:text-white">
                <X className="h-5 w-5" />
              </button>
            </div>
            <p className="text-xs font-bold uppercase tracking-widest text-emerald-400">Show Cashier to Claim</p>
            <p className="mt-1 text-sm font-semibold text-white">{activeCode.offerTitle}</p>
            <div className="my-5 rounded-2xl border-2 border-dashed border-emerald-400/60 bg-black/50 py-5">
              <span className="text-5xl font-black tracking-[0.2em] text-white">#{activeCode.code}</span>
            </div>
            <p className="text-xs text-slate-400">Valid for 5 minutes.</p>
          </div>
        </div>
      )}
    </div>
  );
}
