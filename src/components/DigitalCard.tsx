'use client';
import { Download, Printer } from 'lucide-react';
import Avatar from './Avatar';
import { alertBox, hideLoader, showLoader } from '@/lib/client';
import type { CardData } from '@/lib/types';

export default function DigitalCard({ data }: { data: CardData }) {
  async function downloadPng() {
    const el = document.getElementById('printableCardArea');
    if (!el) return;
    showLoader('Generating PNG...');
    try {
      const html2canvas = (await import('html2canvas')).default;
      const canvas = await html2canvas(el, { scale: 2, useCORS: true, backgroundColor: null });
      hideLoader();
      const a = document.createElement('a');
      a.download = (data.membershipId || 'ASLAMIS_Card') + '.png';
      a.href = canvas.toDataURL('image/png');
      a.click();
    } catch {
      hideLoader();
      alertBox('Tip', 'Use Print / Save PDF if the photo blocks PNG export.', 'info');
    }
  }

  return (
    <div className="space-y-4">
      <div id="printableCardArea" className="rounded-3xl overflow-hidden shadow-xl bg-gradient-to-br from-brand-950 via-brand-900 to-brand-800 text-white p-6 card-pattern border border-brand-700">
        <div className="flex items-center justify-between border-b border-white/15 pb-3 mb-4">
          <div>
            <div className="text-[10px] tracking-[0.2em] uppercase text-gold-400 font-bold">Official Alumni Card</div>
            <div className="text-base font-extrabold tracking-tight">{data.organizationName}</div>
          </div>
          <Avatar
            src={data.logoDisplayUrl}
            name="A"
            className="w-9 h-9 rounded-xl object-cover border border-gold-400/50"
            fallbackClassName="w-9 h-9 rounded-xl bg-gold-400/20 border border-gold-400/50 text-gold-400 flex items-center justify-center font-extrabold"
          />
        </div>
        <div className="flex items-center gap-4">
          <Avatar
            src={data.photoDisplayUrl}
            name={data.fullName}
            className="w-20 h-20 rounded-2xl object-cover border-2 border-gold-400 shadow shrink-0 bg-white"
            fallbackClassName="w-20 h-20 rounded-2xl bg-white/15 border-2 border-gold-400 text-gold-400 font-extrabold text-2xl flex items-center justify-center shrink-0"
          />
          <div className="min-w-0 flex-1 space-y-1">
            <div className="text-lg font-extrabold leading-tight truncate">{data.fullName}</div>
            <div className="text-xs text-emerald-200 truncate">{data.jobTitle || data.orgRole || 'Alumni Member'}</div>
            {data.workplaceLocation && <div className="text-[11px] text-emerald-100/80 truncate">{data.workplaceLocation}</div>}
          </div>
        </div>
        <div className="mt-5 pt-3 border-t border-white/15 grid grid-cols-2 gap-3 text-xs">
          <div>
            <div className="text-[10px] uppercase text-emerald-200/70">Membership ID</div>
            <div className="font-mono font-bold text-gold-400 text-sm">{data.membershipId}</div>
          </div>
          <div className="text-right">
            <div className="text-[10px] uppercase text-emerald-200/70">Valid Period</div>
            <div className="font-bold text-white text-sm">{data.committeePeriod}</div>
          </div>
        </div>
      </div>
      <div className="flex justify-center gap-3 no-print">
        <button onClick={downloadPng} className="btn-primary !px-4 !py-2 !text-xs">
          <Download size={14} /> Download PNG
        </button>
        <button onClick={() => window.print()} className="btn-ghost !px-4 !py-2 bg-white">
          <Printer size={14} /> Print / Save PDF
        </button>
      </div>
    </div>
  );
}
