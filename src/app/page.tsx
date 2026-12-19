import Link from 'next/link';
import { CalendarCheck, Eye, IdCard, Target, Users } from 'lucide-react';
import { getPublicBootstrap } from '@/lib/data';
import Directory from '@/components/Directory';
import LoadError from '@/components/LoadError';

export const dynamic = 'force-dynamic';

export default async function HomePage() {
  let d;
  try {
    d = await getPublicBootstrap();
  } catch (e) {
    return <LoadError error={e} />;
  }
  const s = d.settings;

  return (
    <section className="space-y-8">
      <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-brand-950 via-brand-900 to-brand-800 text-white p-6 sm:p-10 shadow-lg card-pattern">
        <div className="relative z-10 max-w-3xl space-y-4">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/15 border border-white/20 text-gold-400 text-xs font-semibold">
            <CalendarCheck size={14} />
            Committee Period: {s.currentCommitteePeriod}
          </div>
          <h1 className="text-3xl sm:text-5xl font-extrabold tracking-tight leading-tight">{s.organizationName}</h1>
          <p className="text-emerald-100 text-sm sm:text-base max-w-2xl">
            Official alumni network portal connecting graduates across professions, generations, and service initiatives.
          </p>
          <div className="flex flex-wrap gap-3 pt-2">
            <Link href="/membership" className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-gold-500 hover:bg-gold-600 text-brand-950 font-bold text-sm transition shadow">
              <IdCard size={16} /> Join / Renew Membership
            </Link>
            <Link href="/committee" className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-white/15 hover:bg-white/25 text-white font-semibold text-sm border border-white/25 transition">
              <Users size={16} /> View Committee
            </Link>
          </div>
        </div>
        <div className="mt-8 grid grid-cols-3 gap-3 sm:gap-5 max-w-xl">
          {[
            { v: d.members.length, l: 'Active Members', c: 'text-gold-400' },
            { v: d.committeePeriods.length, l: 'Committee Periods', c: 'text-white' },
            { v: d.glimpses.length, l: 'Glimpses Events', c: 'text-white' },
          ].map((x) => (
            <div key={x.l} className="bg-white/10 border border-white/15 rounded-2xl p-3 sm:p-4">
              <div className={`text-2xl sm:text-3xl font-extrabold ${x.c}`}>{x.v}</div>
              <div className="text-[11px] sm:text-xs text-emerald-100">{x.l}</div>
            </div>
          ))}
        </div>
      </div>

      <div className="grid md:grid-cols-2 gap-5">
        <div className="card p-6">
          <div className="w-10 h-10 rounded-xl bg-brand-50 text-brand-800 flex items-center justify-center mb-3">
            <Target size={20} />
          </div>
          <h2 className="text-lg font-bold text-slate-900 mb-2">
            Our Mission <span className="ml-label font-normal ml-1">/ ലക്ഷ്യം</span>
          </h2>
          <p className="text-slate-600 text-sm leading-relaxed whitespace-pre-line">{s.mission}</p>
        </div>
        <div className="card p-6">
          <div className="w-10 h-10 rounded-xl bg-amber-50 text-gold-600 flex items-center justify-center mb-3">
            <Eye size={20} />
          </div>
          <h2 className="text-lg font-bold text-slate-900 mb-2">
            Our Vision <span className="ml-label font-normal ml-1">/ ദർശനം</span>
          </h2>
          <p className="text-slate-600 text-sm leading-relaxed whitespace-pre-line">{s.vision}</p>
        </div>
      </div>

      <Directory members={d.members} period={s.currentCommitteePeriod} />
    </section>
  );
}
