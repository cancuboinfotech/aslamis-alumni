'use client';
import { useState } from 'react';
import Avatar from '../Avatar';
import { alertBox, api, buildForm, checkFile, confirmBox } from '@/lib/client';
import type { Committee } from '@/lib/types';
import type { PanelProps } from './AdminDashboard';

export default function CommitteeManager({ data, mutate }: PanelProps) {
  const period = data.settings.currentCommitteePeriod;
  const blank = { id: '', committeePeriod: period, fullName: '', designation: '', phone: '', displayOrder: '1', photoUrl: '', isCurrent: true };
  const [f, setF] = useState(blank);
  const [file, setFile] = useState<File | null>(null);
  const [fileKey, setFileKey] = useState(0);
  const [currentInput, setCurrentInput] = useState(period);

  const reset = () => {
    setF(blank);
    setFile(null);
    setFileKey((k) => k + 1);
  };

  function edit(c: Committee) {
    setF({ id: c.id, committeePeriod: c.committeePeriod, fullName: c.fullName, designation: c.designation, phone: c.phone, displayOrder: String(c.displayOrder), photoUrl: c.photoUrl, isCurrent: c.isCurrent });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  async function save(e: React.FormEvent) {
    e.preventDefault();
    try {
      checkFile(file);
    } catch (err) {
      return alertBox('Error', (err as Error).message);
    }
    if (await mutate('Saving committee member...', () => api('/api/admin/committees', { form: buildForm(f, file) }))) reset();
  }

  async function remove(id: string) {
    if (await confirmBox('Remove committee member?', { danger: true, confirm: 'Remove' })) {
      mutate('Removing...', () => api(`/api/admin/committees/${id}`, { method: 'DELETE' }));
    }
  }

  const setCurrent = () =>
    currentInput.trim() &&
    mutate('Updating current period...', () => api('/api/admin/committees/current', { json: { period: currentInput } }));

  const inp = 'input !py-2';
  return (
    <div className="space-y-5">
      <form onSubmit={save} className="card p-5 space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="font-bold text-slate-900">{f.id ? 'Edit' : 'Add'} Committee Member</h3>
          <button type="button" onClick={reset} className="text-xs text-slate-500 hover:text-slate-800">Clear Form</button>
        </div>
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
          <input required value={f.committeePeriod} onChange={(e) => setF({ ...f, committeePeriod: e.target.value })} placeholder="Committee Period (e.g. 2026-2027)" className={inp} />
          <input required value={f.fullName} onChange={(e) => setF({ ...f, fullName: e.target.value })} placeholder="Full Name" className={inp} />
          <input required value={f.designation} onChange={(e) => setF({ ...f, designation: e.target.value })} placeholder="Designation (e.g. President)" className={inp} />
          <input type="tel" value={f.phone} onChange={(e) => setF({ ...f, phone: e.target.value })} placeholder="Phone (optional)" className={inp} />
          <input type="number" value={f.displayOrder} onChange={(e) => setF({ ...f, displayOrder: e.target.value })} placeholder="Display Order" className={inp} />
          <input type="url" value={f.photoUrl} onChange={(e) => setF({ ...f, photoUrl: e.target.value })} placeholder="Photo URL (or upload below)" className={inp} />
          <input key={fileKey} type="file" accept="image/*" onChange={(e) => setFile(e.target.files?.[0] || null)} className="file-input lg:col-span-2" />
          <label className="flex items-center gap-2 text-sm text-slate-700">
            <input type="checkbox" checked={f.isCurrent} onChange={(e) => setF({ ...f, isCurrent: e.target.checked })} className="w-4 h-4 accent-brand-700" />
            Is Current Period
          </label>
        </div>
        <button type="submit" className="btn-primary !py-2 font-bold">Save Committee Member</button>
      </form>

      <div className="card p-5 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="font-bold text-slate-900">Saved Committee Members</h3>
          <div className="flex items-center gap-2">
            <input value={currentInput} onChange={(e) => setCurrentInput(e.target.value)} placeholder="Period e.g. 2026-2027" className="px-3 py-1.5 text-xs border border-slate-300 rounded-lg w-40" />
            <button type="button" onClick={setCurrent} className="px-3 py-1.5 rounded-lg bg-amber-500 hover:bg-amber-600 text-brand-950 text-xs font-bold">Set Current</button>
          </div>
        </div>
        {data.committees.length === 0 ? (
          <p className="text-xs text-slate-400">No committee members added yet.</p>
        ) : (
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {data.committees.map((c) => (
              <div key={c.id} className="border border-slate-200 rounded-xl p-3 flex items-center gap-3">
                <Avatar src={c.photoDisplayUrl} name={c.fullName} className="w-11 h-11 rounded-lg object-cover shrink-0" fallbackClassName="w-11 h-11 rounded-lg bg-brand-50 text-brand-800 font-bold flex items-center justify-center shrink-0" />
                <div className="min-w-0 flex-1 text-xs">
                  <div className="font-bold text-slate-900 truncate">{c.fullName}</div>
                  <div className="text-slate-600 truncate">{c.designation}</div>
                  <div className="text-[11px] text-slate-400">
                    {c.committeePeriod} • Order {c.displayOrder}
                    {c.isCurrent && <> • <span className="text-emerald-700 font-bold">Current</span></>}
                  </div>
                </div>
                <div className="flex flex-col gap-1">
                  <button onClick={() => edit(c)} className="text-xs text-brand-700 hover:underline font-semibold">Edit</button>
                  <button onClick={() => remove(c.id)} className="text-xs text-red-600 hover:underline font-semibold">Del</button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
