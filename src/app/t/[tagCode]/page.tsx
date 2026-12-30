'use client';

import { useEffect, useState, useCallback, use } from 'react';
import Link from 'next/link';
import { Loader2, CheckCircle2, MapPinOff, Clock, Star, Wallet, Sparkles, ExternalLink } from 'lucide-react';
import { CATEGORY_THEMES } from '@/lib/themes';
import { Category } from '@prisma/client';

interface CheckInResponse {
  status: 'CHECKED_IN' | 'NEEDS_AUTH' | 'COOLDOWN' | 'OUT_OF_RANGE';
  deviceToken?: string;
  business: {
    id: string;
    name: string;
    category: Category;
    googleReviewUrl?: string | null;
    reviewBonusPoints?: number;
  };
  membership?: {
    id: string;
    pointsBalance: number;
    totalVisits: number;
    hasClaimedReviewBonus: boolean;
  };
  pointsAwarded?: number;
  remainingMinutes?: number;
  distance?: number;
  nextOffer?: { id: string; title: string; pointsRequired: number } | null;
}

export default function CheckInPage({ params }: { params: Promise<{ tagCode: string }> }) {
  const { tagCode } = use(params);
  const [loading, setLoading] = useState(true);
  const [data, setData] = useState<CheckInResponse | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [phone, setPhone] = useState('');
  const [otpSent, setOtpSent] = useState(false);
  const [otp, setOtp] = useState(['', '', '', '']);
  const [devHint, setDevHint] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [reviewClaimed, setReviewClaimed] = useState(false);

  const performCheckIn = useCallback(async () => {
    setLoading(true);
    setError(null);
    let coords: { lat?: number; lng?: number } = {};
    try {
      coords = await new Promise((resolve) => {
        if (!navigator.geolocation) return resolve({});
        const t = setTimeout(() => resolve({}), 3000);
        navigator.geolocation.getCurrentPosition(
          (pos) => {
            clearTimeout(t);
            resolve({ lat: pos.coords.latitude, lng: pos.coords.longitude });
          },
          () => {
            clearTimeout(t);
            resolve({});
          },
          { timeout: 3000, maximumAge: 60000 }
        );
      });
    } catch {
      coords = {};
    }

    const backupToken = typeof window !== 'undefined' ? window.localStorage.getItem('taploop_device_token') : null;
    try {
      const res = await fetch('/api/checkin', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ tagCode, deviceToken: backupToken, ...coords }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'Check-in failed.');
      setData(json);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Something went wrong.');
    } finally {
      setLoading(false);
    }
  }, [tagCode]);

  useEffect(() => {
    performCheckIn();
  }, [performCheckIn]);

  const handleSendOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const res = await fetch('/api/auth/send-otp', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ phone }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error);
      setOtpSent(true);
      if (json.devHint) setDevHint(json.devHint);
    } finally {
      setSubmitting(false);
    }
  };

  const handleVerifyOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    const code = otp.join('');
    if (code.length !== 4) return;
    setSubmitting(true);
    try {
      const res = await fetch('/api/auth/verify-otp', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ phone, code, tagCode }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error);
      if (json.deviceToken) window.localStorage.setItem('taploop_device_token', json.deviceToken);
      setData(json);
    } finally {
      setSubmitting(false);
    }
  };

  const handleClaimReviewBonus = async () => {
    if (!data?.business?.id || !data.business.googleReviewUrl) return;
    window.open(data.business.googleReviewUrl, '_blank', 'noopener,noreferrer');
    const backupToken = window.localStorage.getItem('taploop_device_token');
    const res = await fetch('/api/review-bonus', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ businessId: data.business.id, deviceToken: backupToken }),
    });
    const json = await res.json();
    if (res.ok && json.membership) {
      setReviewClaimed(true);
      setData((prev) => (prev ? { ...prev, membership: json.membership } : prev));
    }
  };

  if (loading) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-slate-950 p-6">
        <Loader2 className="h-10 w-10 animate-spin text-emerald-400" />
        <p className="mt-4 text-sm text-slate-300">Checking you in...</p>
      </div>
    );
  }
  if (error && !data) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-950 p-6 text-rose-200">
        {error}
      </div>
    );
  }
  if (!data) return null;

  const theme = CATEGORY_THEMES[data.business.category] || CATEGORY_THEMES.CAFE;

  return (
    <div className="min-h-screen bg-slate-950 px-4 py-8 text-slate-100">
      <div className="mx-auto max-w-md space-y-5">
        {data.status === 'NEEDS_AUTH' && (
          <div className={`rounded-3xl border border-white/15 bg-gradient-to-br ${theme.gradient} p-6`}>
            <span className={`inline-block rounded-full border px-3 py-0.5 text-xs font-semibold ${theme.badge}`}>
              {theme.label} Rewards
            </span>
            <h1 className="mt-3 text-2xl font-black text-white">{data.business.name}</h1>
            {!otpSent ? (
              <form onSubmit={handleSendOtp} className="mt-6 space-y-4">
                <div className="flex overflow-hidden rounded-xl border border-white/15 bg-black/40">
                  <span className="border-r border-white/10 px-3.5 py-3 text-sm font-bold text-slate-300">+91</span>
                  <input
                    type="tel"
                    maxLength={10}
                    required
                    value={phone}
                    onChange={(e) => setPhone(e.target.value.replace(/\D/g, '').slice(0, 10))}
                    placeholder="9876543210"
                    className="w-full bg-transparent px-3.5 py-3 text-base font-semibold text-white outline-none"
                  />
                </div>
                <button
                  type="submit"
                  disabled={submitting || phone.length !== 10}
                  className="w-full rounded-xl bg-gradient-to-r from-emerald-400 to-teal-500 py-3.5 text-sm font-bold text-slate-950"
                >
                  {submitting ? 'Sending OTP...' : 'Get WhatsApp OTP'}
                </button>
              </form>
            ) : (
              <form onSubmit={handleVerifyOtp} className="mt-6 space-y-4">
                {devHint && (
                  <div className="rounded-lg border border-amber-400/30 bg-amber-500/15 px-3 py-2 text-center text-xs text-amber-200">
                    Mock WhatsApp OTP: <strong>{devHint}</strong>
                  </div>
                )}
                <div className="flex justify-center gap-3">
                  {otp.map((digit, idx) => (
                    <input
                      key={idx}
                      id={`otp-${idx}`}
                      type="text"
                      maxLength={1}
                      value={digit}
                      onChange={(e) => {
                        const val = e.target.value.replace(/\D/g, '');
                        const next = [...otp];
                        next[idx] = val;
                        setOtp(next);
                        if (val && idx < 3) document.getElementById(`otp-${idx + 1}`)?.focus();
                      }}
                      className="h-14 w-14 rounded-xl border border-white/20 bg-black/40 text-center text-2xl font-bold text-white"
                    />
                  ))}
                </div>
                <button
                  type="submit"
                  disabled={submitting || otp.join('').length !== 4}
                  className="w-full rounded-xl bg-gradient-to-r from-emerald-400 to-teal-500 py-3.5 text-sm font-bold text-slate-950"
                >
                  {submitting ? 'Verifying...' : 'Verify & Collect Points'}
                </button>
              </form>
            )}
          </div>
        )}

        {data.status === 'OUT_OF_RANGE' && (
          <div className="rounded-3xl border border-amber-500/30 bg-white/[0.04] p-6 text-center">
            <MapPinOff className="mx-auto h-12 w-12 text-amber-400" />
            <h2 className="mt-4 text-xl font-bold text-white">Too Far From Counter</h2>
            <p className="mt-2 text-sm text-slate-300">Distance: {data.distance}m (max 150m).</p>
          </div>
        )}

        {(data.status === 'CHECKED_IN' || data.status === 'COOLDOWN') && data.membership && (
          <>
            <div className={`rounded-3xl border border-white/15 bg-gradient-to-br ${theme.gradient} p-6`}>
              <div className="flex items-center justify-between">
                <span className={`inline-block rounded-full border px-3 py-0.5 text-xs font-semibold ${theme.badge}`}>
                  {data.business.name}
                </span>
                {data.status === 'CHECKED_IN' ? (
                  <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/20 px-2.5 py-0.5 text-xs font-bold text-emerald-300">
                    <CheckCircle2 className="h-3.5 w-3.5" /> +{data.pointsAwarded} pts
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1 rounded-full bg-amber-500/20 px-2.5 py-0.5 text-xs font-bold text-amber-300">
                    <Clock className="h-3.5 w-3.5" /> Cooldown ({data.remainingMinutes}m)
                  </span>
                )}
              </div>
              <div className="mt-6">
                <p className="text-xs uppercase tracking-widest text-slate-300">Your Balance</p>
                <p className="text-5xl font-black text-white">
                  {data.membership.pointsBalance} <span className="text-lg text-emerald-400">pts</span>
                </p>
                <p className="mt-1 text-xs text-slate-300">Total Visits: {data.membership.totalVisits}</p>
              </div>
              {data.nextOffer && (
                <div className="mt-6">
                  <div className="mb-1.5 flex justify-between text-xs text-slate-200">
                    <span>Next: {data.nextOffer.title}</span>
                    <span className="text-amber-300">
                      {data.nextOffer.pointsRequired - data.membership.pointsBalance} pts left
                    </span>
                  </div>
                  <div className="h-2.5 w-full overflow-hidden rounded-full bg-black/40">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-amber-500 to-amber-300"
                      style={{
                        width: `${Math.min(100, (data.membership.pointsBalance / data.nextOffer.pointsRequired) * 100)}%`,
                      }}
                    />
                  </div>
                </div>
              )}
            </div>

            {data.membership.totalVisits >= 2 &&
              data.business.googleReviewUrl &&
              !data.membership.hasClaimedReviewBonus &&
              !reviewClaimed && (
                <div className="rounded-2xl border border-amber-400/30 bg-amber-500/10 p-5">
                  <div className="flex items-center gap-2 text-amber-300">
                    <Star className="h-5 w-5 fill-amber-400" />
                    <span className="text-xs font-bold uppercase">VIP Bonus</span>
                  </div>
                  <h3 className="mt-2 text-lg font-bold text-white">
                    Rate {data.business.name} on Google & get +{data.business.reviewBonusPoints} pts
                  </h3>
                  <button
                    onClick={handleClaimReviewBonus}
                    className="mt-4 flex w-full items-center justify-center gap-2 rounded-xl bg-amber-400 py-3 text-sm font-bold text-slate-950"
                  >
                    Leave Review & Claim Bonus <ExternalLink className="h-4 w-4" />
                  </button>
                </div>
              )}

            {reviewClaimed && (
              <div className="flex items-center gap-2 rounded-xl border border-emerald-500/30 bg-emerald-500/15 p-4 text-sm text-emerald-300">
                <Sparkles className="h-5 w-5" /> Bonus points added!
              </div>
            )}

            <Link
              href="/my-cards"
              className="flex w-full items-center justify-center gap-2 rounded-xl border border-white/15 bg-white/[0.05] py-3.5 text-sm font-bold text-white"
            >
              <Wallet className="h-4 w-4 text-emerald-400" /> Open My Loyalty Wallet
            </Link>
          </>
        )}
      </div>
    </div>
  );
}
