'use client';
import { useState } from 'react';
import Avatar from './Avatar';
import type { Committee } from '@/lib/types';

export default function CommitteeView({
  committees, periods, defaultPeriod,
}: { committees: Committee[]; periods: string[]; defaultPeriod: string }) {
  const [period, setPeriod] = useState(periods.includes(defaultPeriod) ? defaultPeriod : periods[0] || '');
  const list = committees.filter((c) => c.committeePeriod === period);

  return (
    <section className="space-y-6">
      <div className="card p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-extrabold text-slate-900">
            Executive Committee <span className="ml-label font-normal ml-1">/ കമ്മിറ്റി</span>
          </h2>
          <p className="text-sm text-slate-500">Browse current and previous committee office bearers.</p>
        </div>
        <label className="flex items-center gap-2 text-xs font-semibold text-slate-600">
          Period:
          <select value={period} onChange={(e) => setPeriod(e.target.value)} className="input !py-2 !w-auto bg-slate-50 font-medium">
            {periods.map((p) => (
              <option key={p} value={p}>{p}</option>
            ))}
          </select>
        </label>
      </div>

      {list.length === 0 ? (
        <div className="empty-box">No committee members added for this period yet.</div>
      ) : (
        <div className="grid sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-5">
          {list.map((c) => (
            <div key={c.id} className="card overflow-hidden hover:shadow-md transition text-center">
              <Avatar
                src={c.photoDisplayUrl}
                name={c.fullName}
                className="w-full h-56 object-cover bg-slate-100"
                fallbackClassName="w-full h-56 bg-brand-50 text-brand-800 text-4xl font-extrabold flex items-center justify-center"
              />
              <div className="p-4">
                <h3 className="font-bold text-slate-900">{c.fullName}</h3>
                <p className="text-xs font-semibold text-gold-600 uppercase tracking-wide mt-1">{c.designation}</p>
                <p className="text-[11px] text-slate-400 mt-1">{c.committeePeriod}</p>
              </div>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}
