'use client';

import { useEffect, useState } from 'react';
import QRCode from 'qrcode';
import { Printer, X, Wifi } from 'lucide-react';

interface PrintTentCardModalProps {
  isOpen: boolean;
  onClose: () => void;
  businessName: string;
  tagCode: string;
  offers: Array<{ id: string; title: string; pointsRequired: number }>;
}

export default function PrintTentCardModal({
  isOpen,
  onClose,
  businessName,
  tagCode,
  offers,
}: PrintTentCardModalProps) {
  const [qrDataUrl, setQrDataUrl] = useState('');

  useEffect(() => {
    if (!isOpen) return;
    const baseUrl = typeof window !== 'undefined' ? window.location.origin : 'http://localhost:3000';
    QRCode.toDataURL(`${baseUrl}/t/${tagCode}`, {
      width: 600,
      margin: 1,
      color: { dark: '#0f172a', light: '#ffffff' },
    }).then(setQrDataUrl);
  }, [isOpen, tagCode]);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/80 p-4 backdrop-blur-sm">
      <div className="relative max-h-[95vh] overflow-auto rounded-2xl bg-white p-6 shadow-2xl">
        <div className="mb-4 flex items-center justify-between gap-4">
          <div>
            <h3 className="text-lg font-bold text-slate-900">A5 Counter Tent Card (148 × 210 mm)</h3>
            <p className="text-xs text-slate-500">All dashboard UI is hidden during print.</p>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={() => window.print()}
              className="flex items-center gap-2 rounded-lg bg-slate-900 px-4 py-2 text-sm font-semibold text-white hover:bg-slate-800"
            >
              <Printer className="h-4 w-4" /> Print A5
            </button>
            <button
              onClick={onClose}
              className="rounded-lg border border-slate-200 p-2 text-slate-600 hover:bg-slate-100"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>
        <div
          id="printable-a5-card"
          className="mx-auto flex flex-col justify-between overflow-hidden rounded-xl border-2 border-slate-900 bg-white p-8 text-center text-slate-900"
          style={{ width: '148mm', height: '210mm' }}
        >
          <div className="rounded-2xl border-2 border-dashed border-emerald-500 bg-emerald-50/70 py-4">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-emerald-600 text-white">
              <Wifi className="h-6 w-6 rotate-90" />
            </div>
            <p className="mt-2 text-sm font-extrabold uppercase tracking-widest text-emerald-800">
              Tap Phone Here
            </p>
          </div>
          <div className="my-2">
            <p className="text-xs font-bold uppercase tracking-[0.25em] text-slate-400">VIP Rewards Club</p>
            <h1 className="mt-1 text-3xl font-black tracking-tight text-slate-900">{businessName}</h1>
            <p className="mt-1 text-sm font-medium text-slate-600">No app download. Earn in 1 second.</p>
          </div>
          <div className="mx-auto rounded-2xl border-2 border-slate-900 bg-white p-3 shadow-sm">
            {qrDataUrl && <img src={qrDataUrl} alt="Scan QR Code" className="h-44 w-44 object-contain" />}
          </div>
          <div className="rounded-xl bg-slate-900 p-4 text-left text-white">
            <p className="mb-2 text-[10px] font-bold uppercase tracking-widest text-emerald-400">
              Member Rewards
            </p>
            <ul className="space-y-1.5 text-sm">
              {offers.slice(0, 3).map((offer) => (
                <li key={offer.id} className="flex items-center justify-between font-medium">
                  <span>{offer.title}</span>
                  <span className="rounded bg-emerald-500/20 px-2 py-0.5 text-xs font-bold text-emerald-300">
                    {offer.pointsRequired} pts
                  </span>
                </li>
              ))}
            </ul>
          </div>
          <p className="text-[10px] font-semibold uppercase tracking-widest text-slate-400">
            Powered by TapLoop • Tag: {tagCode}
          </p>
        </div>
      </div>
    </div>
  );
}
