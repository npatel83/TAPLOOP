import Link from 'next/link';
import { Wifi, MessageSquare, ShieldCheck, Gift, Check, ArrowRight, Wallet, Sparkles } from 'lucide-react';
import LiveSimulator from '@/components/LiveSimulator';

export default function LandingPage() {
  return (
    <div className="min-h-screen bg-slate-950 text-slate-100">
      <header className="sticky top-0 z-40 border-b border-white/10 bg-slate-950/75 backdrop-blur-xl">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-4">
          <Link href="/" className="flex items-center gap-2">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-emerald-400 to-teal-500 text-slate-950">
              <Wifi className="h-5 w-5 rotate-90" />
            </div>
            <span className="text-xl font-extrabold tracking-tight text-white">TapLoop</span>
          </Link>
          <nav className="hidden items-center gap-8 text-sm font-medium text-slate-300 md:flex">
            <a href="#how" className="hover:text-white">How it Works</a>
            <a href="#features" className="hover:text-white">Features</a>
            <a href="#pricing" className="hover:text-white">Pricing</a>
            <Link href="/my-cards" className="hover:text-white">My Wallet</Link>
            <Link href="/merchant-login" className="hover:text-emerald-300">Merchant Login</Link>
          </nav>
          <Link
            href="/t/pilot_001"
            className="inline-flex items-center gap-1.5 rounded-full bg-gradient-to-r from-emerald-400 to-teal-500 px-4 py-2 text-sm font-bold text-slate-950 shadow-lg shadow-emerald-500/20 transition hover:brightness-110"
          >
            Try Live Scan <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </header>

      <section className="mx-auto grid max-w-6xl items-center gap-12 px-4 py-16 lg:grid-cols-2 lg:py-24">
        <div>
          <span className="inline-flex items-center gap-2 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-3.5 py-1 text-xs font-semibold text-emerald-300">
            <Sparkles className="h-3.5 w-3.5" /> Built for Local Businesses
          </span>
          <h1 className="mt-5 text-4xl font-black leading-tight tracking-tight text-white sm:text-5xl lg:text-6xl">
            Turn walk-ins into{' '}
            <span className="bg-gradient-to-r from-emerald-400 to-teal-400 bg-clip-text text-transparent">
              repeat regulars
            </span>{' '}
            in one tap.
          </h1>
          <p className="mt-5 max-w-xl text-base leading-relaxed text-slate-400 sm:text-lg">
            Zero app downloads. Zero POS integration. Place an NFC + QR standee in Sargasan,
            Kudasan, Infocity, SG Highway, or Prahlad Nagar.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Link
              href="/t/pilot_001"
              className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-emerald-400 to-teal-500 px-6 py-3.5 text-sm font-bold text-slate-950"
            >
              Try Live Demo Scan <ArrowRight className="h-4 w-4" />
            </Link>
            <Link
              href="/admin"
              className="inline-flex items-center gap-2 rounded-xl border border-white/15 bg-white/[0.04] px-6 py-3.5 text-sm font-semibold text-white"
            >
              Field Admin Console
            </Link>
          </div>
        </div>
        <LiveSimulator />
      </section>

      <section id="how" className="border-t border-white/10 py-20">\n        <div className="mx-auto max-w-6xl px-4 pb-8"><h2 className="text-3xl font-black text-white">How TapLoop Works</h2><p className="mt-2 text-slate-400">A simple three-step loyalty journey.</p></div>
        <div className="mx-auto max-w-6xl px-4 grid gap-6 md:grid-cols-3">
          {[
            ['01', 'Tap NFC or Scan QR', 'First-timers verify via 1-step WhatsApp OTP; regulars check in silently.'],
            ['02', 'Auto WhatsApp Nudge', 'Instant balance receipt shows points earned and rewards ahead.'],
            ['03', '1-Tap Counter Redeem', '5-minute 4-digit code pops up live on the merchant console.'],
          ].map(([step, title, desc]) => (
            <div key={step} className="rounded-2xl border border-white/10 bg-white/[0.04] p-6">
              <span className="text-xs font-black tracking-widest text-emerald-400">STEP {step}</span>
              <h3 className="mt-3 text-xl font-bold text-white">{title}</h3>
              <p className="mt-2 text-sm text-slate-400">{desc}</p>
            </div>
          ))}
        </div>
      </section>

      <section id="features" className="border-t border-white/10 py-20">\n        <div className="mx-auto max-w-6xl px-4 pb-8"><h2 className="text-3xl font-black text-white">Loyalty Features</h2><p className="mt-2 text-slate-400">Tools that help local businesses build repeat visits.</p></div>
        <div className="mx-auto max-w-6xl px-4 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {[
            [Wallet, 'Shop-Specific Wallets', 'Isolated balances per business.'],
            [MessageSquare, 'WhatsApp Receipts', 'Meta Cloud API with console fallback.'],
            [ShieldCheck, '150m GPS Anti-Fraud', 'Geofence + cooldown protection.'],
            [Gift, 'Custom Offer Tiers', '2x Happy Hour & Google Review bonus.'],
          ].map(([Icon, title, desc]) => {
            const Comp = Icon as typeof Wallet;
            return (
              <div key={title as string} className="rounded-2xl border border-white/10 bg-white/[0.04] p-6">
                <Comp className="h-6 w-6 text-emerald-400" />
                <h3 className="mt-4 text-lg font-bold text-white">{title as string}</h3>
                <p className="mt-2 text-sm text-slate-400">{desc as string}</p>
              </div>
            );
          })}
        </div>
      </section>

      <section id="pricing" className="border-t border-white/10 py-20">\n        <div className="mx-auto max-w-6xl px-4 pb-8"><h2 className="text-3xl font-black text-white">Simple Monthly Plans</h2><p className="mt-2 text-slate-400">Choose a plan that fits your business.</p></div>
        <div className="mx-auto max-w-6xl px-4 grid gap-6 lg:grid-cols-3">
          {[
            ['Starter QR', '₹299', false, ['1 QR standee', 'Up to 3 offers', 'In-app progress bar']],
            ['Growth Hybrid', '₹699', true, ['1 Hybrid NFC+QR Standee', '500 WhatsApp receipts/mo', 'Google Review booster']],
            ['Pro Multi-Counter', '₹1,299', false, ['2 Hybrid NFC+QR Standees', '1,500 WhatsApp receipts/mo', 'Priority support']],
          ].map(([name, price, highlight, features]) => (
            <div
              key={name as string}
              className={`rounded-2xl border p-8 ${
                highlight ? 'border-emerald-400/50 bg-emerald-500/[0.07]' : 'border-white/10 bg-white/[0.04]'
              }`}
            >
              <h3 className="text-xl font-bold text-white">{name as string}</h3>
              <p className="mt-4 text-4xl font-black text-white">
                {price as string} <span className="text-sm font-normal text-slate-400">/mo</span>
              </p>
              <ul className="mt-6 space-y-3 text-sm text-slate-300">
                {(features as string[]).map((f) => (
                  <li key={f} className="flex items-center gap-2.5">
                    <Check className="h-4 w-4 text-emerald-400" /> {f}
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
