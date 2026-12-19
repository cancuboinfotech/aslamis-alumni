'use client';
import { useCallback, useEffect, useState } from 'react';
import { ChevronLeft, ChevronRight, Images, X } from 'lucide-react';
import type { Glimpse } from '@/lib/types';

const ALL = '__ALL__';

export default function GlimpsesView({
  glimpses, periods, currentPeriod,
}: { glimpses: Glimpse[]; periods: string[]; currentPeriod: string }) {
  const [period, setPeriod] = useState(periods.includes(currentPeriod) ? currentPeriod : ALL);
  const [box, setBox] = useState<{ ev: Glimpse; idx: number } | null>(null);
  const list = period === ALL ? glimpses : glimpses.filter((g) => g.committeePeriod === period);

  const shift = useCallback(
    (d: number) =>
      setBox((b) => (b ? { ev: b.ev, idx: (b.idx + d + b.ev.imageDisplayUrls.length) % b.ev.imageDisplayUrls.length } : b)),
    [],
  );

  useEffect(() => {
    if (!box) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setBox(null);
      if (e.key === 'ArrowRight') shift(1);
      if (e.key === 'ArrowLeft') shift(-1);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [box, shift]);

  const open = (ev: Glimpse, idx: number) => ev.imageDisplayUrls.length && setBox({ ev, idx });

  return (
    <section className="space-y-6">
      <div className="card p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-extrabold text-slate-900">
            Glimpses <span className="ml-label font-normal ml-1">/ ഓർമ്മച്ചിത്രങ്ങൾ</span>
          </h2>
          <p className="text-sm text-slate-500">Event highlights and photo galleries from association programs.</p>
        </div>
        <label className="flex items-center gap-2 text-xs font-semibold text-slate-600">
          Period:
          <select value={period} onChange={(e) => setPeriod(e.target.value)} className="input !py-2 !w-auto bg-slate-50 font-medium">
            {periods.map((p) => (
              <option key={p} value={p}>{p}</option>
            ))}
            <option value={ALL}>All Periods</option>
          </select>
        </label>
      </div>

      {list.length === 0 ? (
        <div className="empty-box">No events found for the selected committee period.</div>
      ) : (
        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
          {list.map((g) => {
            const urls = g.imageDisplayUrls;
            return (
              <div key={g.id} className="card overflow-hidden flex flex-col">
                {urls[0] ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={urls[0]} alt={g.eventTitle} onClick={() => open(g, 0)} className="w-full h-48 object-cover cursor-pointer hover:opacity-95 transition" />
                ) : (
                  <div className="w-full h-48 bg-slate-100 text-slate-400 flex items-center justify-center">
                    <Images size={32} />
                  </div>
                )}
                {urls.length > 1 && (
                  <div className="flex gap-1.5 px-4 pt-3 overflow-x-auto no-scrollbar">
                    {urls.slice(0, 5).map((u, i) => (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img key={u + i} src={u} alt="" onClick={() => open(g, i)} className="w-12 h-12 rounded-lg object-cover border border-slate-200 cursor-pointer hover:ring-2 hover:ring-brand-600 shrink-0" />
                    ))}
                    {urls.length > 5 && (
                      <button onClick={() => open(g, 5)} className="w-12 h-12 rounded-lg bg-slate-800 text-white text-xs font-bold flex items-center justify-center shrink-0">
                        +{urls.length - 5}
                      </button>
                    )}
                  </div>
                )}
                <div className="p-4 flex-1 flex flex-col gap-1.5">
                  <div className="flex items-center justify-between text-[11px] text-slate-500">
                    <span className="font-semibold text-brand-700 bg-brand-50 px-2 py-0.5 rounded">{g.committeePeriod}</span>
                    <span>{g.eventDate}</span>
                  </div>
                  <h3 className="font-bold text-slate-900 mt-1">{g.eventTitle}</h3>
                  <p className="text-xs text-slate-600 leading-relaxed whitespace-pre-line">{g.description}</p>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {box && (
        <div className="fixed inset-0 z-50 bg-black/90 flex items-center justify-center p-4" onClick={() => setBox(null)}>
          <button onClick={() => setBox(null)} className="absolute top-4 right-4 text-white/80 hover:text-white" aria-label="Close">
            <X size={30} />
          </button>
          <button onClick={(e) => { e.stopPropagation(); shift(-1); }} className="absolute left-3 sm:left-6 text-white/80 hover:text-white bg-black/40 w-11 h-11 rounded-full flex items-center justify-center" aria-label="Previous">
            <ChevronLeft />
          </button>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={box.ev.imageDisplayUrls[box.idx]} alt="Event photo" onClick={(e) => e.stopPropagation()} className="max-h-[85vh] max-w-[90vw] rounded-xl shadow-2xl object-contain" />
          <button onClick={(e) => { e.stopPropagation(); shift(1); }} className="absolute right-3 sm:right-6 text-white/80 hover:text-white bg-black/40 w-11 h-11 rounded-full flex items-center justify-center" aria-label="Next">
            <ChevronRight />
          </button>
          <div className="absolute bottom-4 left-1/2 -translate-x-1/2 text-white text-xs bg-black/60 px-4 py-1.5 rounded-full">
            {box.ev.eventTitle} ({box.idx + 1} / {box.ev.imageDisplayUrls.length})
          </div>
        </div>
      )}
    </section>
  );
}
