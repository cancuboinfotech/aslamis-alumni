'use client';
import { useMemo, useState } from 'react';
import { Award, Briefcase, MapPin, Search } from 'lucide-react';
import Avatar from './Avatar';
import type { PublicMember } from '@/lib/types';

export default function Directory({ members, period }: { members: PublicMember[]; period: string }) {
  const [q, setQ] = useState('');
  const [sector, setSector] = useState('');
  const sectors = useMemo(
    () => [...new Set(members.map((m) => m.professionSector).filter(Boolean))].sort(),
    [members],
  );
  const filtered = members.filter((m) => {
    if (sector && m.professionSector !== sector) return false;
    const needle = q.trim().toLowerCase();
    if (!needle) return true;
    return [m.fullName, m.membershipId, m.professionSector, m.jobTitle, m.workplaceLocation, m.orgRole].some((v) =>
      String(v || '').toLowerCase().includes(needle),
    );
  });

  return (
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h2 className="text-2xl font-extrabold text-slate-900">Registered Members Directory</h2>
          <p className="text-sm text-slate-500">
            Approved alumni members for <span className="font-semibold text-brand-800">{period}</span> (private contact
            details hidden).
          </p>
        </div>
        <div className="flex flex-col sm:flex-row gap-2.5 w-full sm:w-auto">
          <div className="relative">
            <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search name, ID, role, workplace..." className="input !py-2 !pl-9 sm:w-64" />
          </div>
          <select value={sector} onChange={(e) => setSector(e.target.value)} className="input !py-2 sm:w-auto">
            <option value="">All Sectors</option>
            {sectors.map((s) => (
              <option key={s} value={s}>{s}</option>
            ))}
          </select>
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="empty-box">No approved members match your current filter.</div>
      ) : (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {filtered.map((m, i) => (
            <div key={(m.membershipId || m.fullName) + i} className="card p-5 hover:shadow-md transition flex flex-col gap-3">
              <div className="flex items-start gap-3.5">
                <Avatar
                  src={m.photoDisplayUrl}
                  name={m.fullName}
                  className="w-14 h-14 rounded-2xl object-cover border border-slate-200 shrink-0"
                  fallbackClassName="w-14 h-14 rounded-2xl bg-brand-100 text-brand-900 font-bold text-lg flex items-center justify-center shrink-0"
                />
                <div className="min-w-0 flex-1">
                  <h3 className="font-bold text-slate-900 truncate">{m.fullName}</h3>
                  <div className="text-xs font-mono text-brand-800 bg-brand-50 inline-block px-2 py-0.5 rounded mt-1">
                    {m.membershipId || 'Approved'}
                  </div>
                </div>
              </div>
              <div className="text-xs text-slate-600 space-y-1.5 border-t border-slate-100 pt-3">
                {(m.jobTitle || m.professionSector) && (
                  <div className="flex items-center gap-2">
                    <Briefcase size={13} className="text-slate-400 shrink-0" />
                    {[m.jobTitle, m.professionSector].filter(Boolean).join(' • ')}
                  </div>
                )}
                {m.workplaceLocation && (
                  <div className="flex items-center gap-2">
                    <MapPin size={13} className="text-slate-400 shrink-0" />
                    {m.workplaceLocation}
                  </div>
                )}
                {m.orgRole && (
                  <div className="flex items-center gap-2">
                    <Award size={13} className="text-gold-600 shrink-0" />
                    <span className="font-medium text-slate-800">{m.orgRole}</span>
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
