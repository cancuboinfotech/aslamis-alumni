'use client';
import { useState } from 'react';
import { CircleX, Clock, Hourglass, Info, LogOut, RotateCw, Send } from 'lucide-react';
import Avatar from './Avatar';
import DigitalCard from './DigitalCard';
import ProfileFields, { pickProfile, type ProfileValues } from './ProfileFields';
import { alertBox, api, buildForm, checkFile, run, toast } from '@/lib/client';
import { EDITABLE_KEYS, FIELD_LABELS } from '@/lib/fields';
import { statusClasses } from '@/lib/utils';
import type { Member, MemberDashboard as Dash, PublicSettings } from '@/lib/types';

type Tab = 'card' | 'profile' | 'edit';

export default function MemberDashboard({
  initial, initialSettings, onLogout, onExpired,
}: { initial: Member; initialSettings: PublicSettings; onLogout: () => void; onExpired: () => void }) {
  const [m, setM] = useState(initial);
  const [s, setS] = useState(initialSettings);
  const [tab, setTab] = useState<Tab>('card');
  const [edit, setEdit] = useState<ProfileValues>(() => pickProfile(initial));
  const [file, setFile] = useState<File | null>(null);
  const [fileKey, setFileKey] = useState(0);

  async function refresh(silent = false) {
    try {
      const d = silent ? await api<Dash>('/api/member') : await run('Refreshing profile...', () => api<Dash>('/api/member'));
      if (!d) return;
      setM(d.member);
      setS(d.settings);
      setEdit(pickProfile(d.member));
      if (!silent) toast('success', 'Profile updated.');
    } catch (e) {
      if ((e as { status?: number }).status === 401) onExpired();
    }
  }

  async function submitEdit(e: React.FormEvent) {
    e.preventDefault();
    try {
      checkFile(file);
    } catch (err) {
      return alertBox('File Error', (err as Error).message);
    }
    const res = await run('Submitting edit request...', () =>
      api('/api/member/edit-request', { form: buildForm(edit, file) }),
    );
    if (!res) return;
    toast('success', res.message);
    setFile(null);
    setFileKey((k) => k + 1);
    refresh(true);
  }

  const tabBtn = (t: Tab, label: string) => (
    <button
      onClick={() => setTab(t)}
      className={`px-4 py-2 rounded-xl text-sm font-semibold whitespace-nowrap ${
        tab === t ? 'bg-brand-800 text-white' : 'bg-white border border-slate-200 text-slate-600'
      }`}
    >
      {label}
    </button>
  );

  return (
    <div className="space-y-6">
      <div className="card p-5 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <Avatar
            src={m.photoDisplayUrl}
            name={m.fullName}
            className="w-14 h-14 rounded-2xl object-cover border border-slate-200"
            fallbackClassName="w-14 h-14 rounded-2xl bg-brand-100 text-brand-900 font-bold text-xl flex items-center justify-center border border-slate-200"
          />
          <div>
            <h2 className="text-xl font-extrabold text-slate-900">{m.fullName}</h2>
            <div className="flex flex-wrap items-center gap-2 mt-1">
              <span className="text-xs font-mono bg-slate-100 text-slate-700 px-2 py-0.5 rounded-md">
                {m.membershipId || 'ID Pending Sanction'}
              </span>
              <span className={`text-xs font-bold px-2.5 py-0.5 rounded-full ${statusClasses(m.membershipStatus)}`}>{m.membershipStatus}</span>
              <span className="text-xs text-slate-500">Period: {m.committeePeriod || '-'}</span>
            </div>
          </div>
        </div>
        <div className="flex gap-2">
          <button onClick={() => refresh()} className="btn-ghost"><RotateCw size={13} /> Refresh</button>
          <button onClick={onLogout} className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-red-50 text-red-700 text-xs font-bold hover:bg-red-100">
            <LogOut size={13} /> Logout
          </button>
        </div>
      </div>

      {m.editRequestStatus === 'Pending' && (
        <div className="rounded-2xl p-4 text-sm font-medium border bg-blue-50 border-blue-200 text-blue-900 flex items-center gap-2">
          <Clock size={16} /> Your profile edit request is currently <strong>pending Admin review</strong>.
        </div>
      )}
      {m.editRequestStatus === 'Rejected' && (
        <div className="rounded-2xl p-4 text-sm font-medium border bg-red-50 border-red-200 text-red-900 flex items-center gap-2">
          <CircleX size={16} /> Your previous edit request was <strong>rejected by Admin</strong>. You may submit a new request if needed.
        </div>
      )}

      <div className="flex gap-2 overflow-x-auto no-scrollbar">
        {tabBtn('card', 'Digital Card')}
        {tabBtn('profile', 'My Profile')}
        {tabBtn('edit', 'Request Edit')}
      </div>

      {tab === 'card' && (
        <div className="max-w-md mx-auto">
          {m.membershipStatus === 'Approved' ? (
            <DigitalCard
              data={{
                organizationName: s.organizationName,
                logoDisplayUrl: s.logoDisplayUrl,
                fullName: m.fullName,
                membershipId: m.membershipId,
                committeePeriod: m.committeePeriod,
                jobTitle: m.jobTitle,
                workplaceLocation: m.workplaceLocation,
                orgRole: m.orgRole,
                photoDisplayUrl: m.photoDisplayUrl,
              }}
            />
          ) : (
            <div className="empty-box !p-8 !text-slate-600">
              <Hourglass className="mx-auto text-amber-500 mb-2" size={26} />
              <p className="font-semibold">Digital Membership Card Unavailable</p>
              <p className="text-xs text-slate-500 mt-1">
                Current status: <strong>{m.membershipStatus}</strong>. Your digital card activates once approved by Admin.
              </p>
            </div>
          )}
        </div>
      )}

      {tab === 'profile' && (
        <div className="card p-6 grid sm:grid-cols-2 lg:grid-cols-3 gap-4 text-sm">
          {[...EDITABLE_KEYS, 'age' as const].map((k) => (
            <div key={k} className="bg-slate-50 rounded-xl p-3 border border-slate-100">
              <div className="text-[11px] font-semibold text-slate-500 uppercase">{FIELD_LABELS[k]}</div>
              <div className="text-slate-900 font-medium mt-0.5 break-words whitespace-pre-line">{m[k] || '—'}</div>
            </div>
          ))}
        </div>
      )}

      {tab === 'edit' && (
        <form onSubmit={submitEdit} className="card p-6 space-y-5">
          <div className="bg-blue-50 border border-blue-200 rounded-xl p-3.5 text-xs text-blue-900 flex items-start gap-2">
            <Info size={15} className="shrink-0" />
            <span>Submitted edits do <strong>not</strong> overwrite your record immediately. They are sent to the Admin for approval.</span>
          </div>
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
            <ProfileFields values={edit} onChange={(k, v) => setEdit((x) => ({ ...x, [k]: v }))} />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Upload New Photo (optional)</label>
            <input key={fileKey} type="file" accept="image/*,application/pdf" onChange={(e) => setFile(e.target.files?.[0] || null)} className="file-input" />
          </div>
          <button type="submit" className="btn-primary font-bold"><Send size={15} /> Submit Edit Request</button>
        </form>
      )}
    </div>
  );
}
