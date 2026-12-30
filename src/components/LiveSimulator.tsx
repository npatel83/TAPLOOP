'use client';

import { useState } from 'react';
import { Smartphone, Sparkles, CheckCircle2, RotateCcw, Wifi } from 'lucide-react';

export default function LiveSimulator() {
  const [points, setPoints] = useState(10);
  const [visits, setVisits] = useState(1);
  const [pulse, setPulse] = useState(false);

  const target = 30;
  const progress = Math.min(100, (points / target) * 100);
  const unlocked = points >= target;

  const handleTap = () => {
    setPulse(true);
    setPoints((p) => p + 10);
    setVisits((v) => v + 1);
    setTimeout(() => setPulse(false), 600);
  };

  return (
    <div className="relative mx-auto w-full max-w-[330px]">
      <div className="absolute -inset-4 rounded-[2.5rem] bg-gradient-to-tr from-emerald-500/20 via-teal-500/10 to-amber-500/10 blur-2xl" />
      <div className="relative rounded-[2.25rem] border border-white/15 bg-slate-900/90 p-3 shadow-2xl backdrop-blur-xl">
        <div className="mx-auto mb-3 h-1.5 w-16 rounded-full bg-white/15" />
        <div
          className={`relative overflow-hidden rounded-2xl border border-white/15 bg-gradient-to-br from-amber-900 via-stone-900 to-neutral-950 p-5 transition-transform duration-300 ${
            pulse ? 'scale-[1.02] ring-2 ring-emerald-400' : 'scale-100'
          }`}
        >
          <div className="flex items-start justify-between">
            <div>
              <span className="inline-flex items-center gap-1 rounded-full border border-amber-500/30 bg-amber-500/15 px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-amber-300">
                Cafe • Sargasan
              </span>
              <h3 className="mt-2 text-lg font-bold text-white">Brew House Cafe</h3>
            </div>
            <Wifi className="h-5 w-5 rotate-90 text-emerald-400/80" />
          </div>
          <div className="mt-6 flex items-end justify-between">
            <div>
              <p className="text-[11px] uppercase tracking-wider text-stone-400">Point Balance</p>
              <p className="text-4xl font-extrabold tracking-tight text-white">
                {points} <span className="text-sm font-medium text-emerald-400">pts</span>
              </p>
            </div>
            <p className="text-xs font-medium text-stone-300">{visits} Visits</p>
          </div>
          <div className="mt-5">
            <div className="mb-1.5 flex items-center justify-between text-xs">
              <span className="text-stone-300">Free Cold Coffee</span>
              <span className={unlocked ? 'font-bold text-emerald-400' : 'text-amber-300'}>
                {unlocked ? 'UNLOCKED!' : `${target - points} pts left`}
              </span>
            </div>
            <div className="h-2.5 w-full overflow-hidden rounded-full bg-black/40">
              <div
                className={`h-full rounded-full transition-all duration-500 ${
                  unlocked
                    ? 'bg-gradient-to-r from-emerald-400 to-teal-400'
                    : 'bg-gradient-to-r from-amber-500 to-amber-300'
                }`}
                style={{ width: `${progress}%` }}
              />
            </div>
          </div>
        </div>
        <div className="mt-4 space-y-2.5 px-1 pb-2">
          {unlocked ? (
            <div className="flex items-center gap-2 rounded-xl border border-emerald-500/30 bg-emerald-500/15 px-3 py-2.5 text-xs font-medium text-emerald-300">
              <CheckCircle2 className="h-4 w-4 shrink-0" />
              Reward unlocked! Ready to redeem at counter.
            </div>
          ) : (
            <div className="flex items-center gap-2 rounded-xl border border-white/10 bg-white/[0.04] px-3 py-2.5 text-xs text-slate-300">
              <Sparkles className="h-4 w-4 shrink-0 text-amber-400" />
              Tap NFC standee again to simulate repeat visit.
            </div>
          )}
          <div className="flex gap-2">
            <button
              onClick={handleTap}
              className="flex flex-1 items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-emerald-400 to-teal-500 px-4 py-3 text-sm font-bold text-slate-950 shadow-lg shadow-emerald-500/20 transition hover:brightness-110 active:scale-95"
            >
              <Smartphone className="h-4 w-4" />
              Simulate Counter NFC Tap (+10 pts)
            </button>
            {points > 10 && (
              <button
                onClick={() => {
                  setPoints(10);
                  setVisits(1);
                }}
                title="Reset Simulator"
                className="rounded-xl border border-white/10 bg-white/5 px-3 text-slate-300 transition hover:bg-white/10"
              >
                <RotateCcw className="h-4 w-4" />
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
