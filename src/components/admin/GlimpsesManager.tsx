'use client';
import { useState } from 'react';
import { alertBox, api, buildForm, checkFile, confirmBox } from '@/lib/client';
import { toDisplayUrl } from '@/lib/utils';
import type { Glimpse } from '@/lib/types';
import type { PanelProps } from './AdminDashboard';

export default function GlimpsesManager({ data, mutate }: PanelProps) {
  const blank = { id: '', eventTitle: '', committeePeriod: data.settings.currentCommitteePeriod, eventDate: '', description: '' };
  const [f, setF] = useState(blank);
  const [existing, setExisting] = useState<string[]>([]);
  const [files, setFiles] = useState<File[]>([]);
  const [fileKey, setFileKey] = useState(0);

  const reset = () => {
    setF(blank);
    setExisting([]);
    setFiles([]);
    setFileKey((k) => k + 1);
  };

  function edit(g: Glimpse) {
    setF({ id: g.id, eventTitle: g.eventTitle, committeePeriod: g.committeePeriod, eventDate: g.eventDate, description: g.description });
    setExisting([...g.imageUrls]);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  async function save(e: React.FormEvent) {
    e.preventDefault();
    try {
      files.forEach(checkFile);
    } catch (err) {
      return alertBox('File Error', (err as Error).message);
    }
    const ok = await mutate('Uploading & saving event...', () =>
      api('/api/admin/glimpses', { form: buildForm({ ...f, existingImageUrls: existing }, null, files) }),
    );
    if (ok) reset();
  }

  async function remove(id: string) {
    if (await confirmBox('Delete this event?', { danger: true, confirm: 'Delete' })) {
      mutate('Deleting event...', () => api(`/api/admin/glimpses/${id}`, { method: 'DELETE' }));
    }
  }

  const inp = 'input !py-2';
  return (
    <div className="space-y-5">
      <form onSubmit={save} className="card p-5 space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="font-bold text-slate-900">{f.id ? 'Edit' : 'Add'} Glimpse Event</h3>
          <button type="button" onClick={reset} className="text-xs text-slate-500 hover:text-slate-800">Clear Form</button>
        </div>
        <div className="grid sm:grid-cols-3 gap-3">
          <input required value={f.eventTitle} onChange={(e) => setF({ ...f, eventTitle: e.target.value })} placeholder="Event Title" className={inp} />
          <input required value={f.committeePeriod} onChange={(e) => setF({ ...f, committeePeriod: e.target.value })} placeholder="Committee Period (e.g. 2026-2027)" className={inp} />
          <input type="date" value={f.eventDate} onChange={(e) => setF({ ...f, eventDate: e.target.value })} className={inp} />
        </div>
        <textarea rows={2} value={f.description} onChange={(e) => setF({ ...f, description: e.target.value })} placeholder="Event description..." className={inp} />
        {existing.length > 0 && (
          <div className="flex flex-wrap gap-2">
            {existing.map((u, i) => (
              <div key={u + i} className="relative">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={toDisplayUrl(u)} alt="" className="w-16 h-16 rounded-lg object-cover border" />
                <button type="button" onClick={() => setExisting(existing.filter((_, j) => j !== i))} className="absolute -top-1.5 -right-1.5 w-5 h-5 rounded-full bg-red-600 text-white text-xs leading-none" aria-label="Remove photo">
                  &times;
                </button>
              </div>
            ))}
          </div>
        )}
        <div>
          <label className="block text-xs font-semibold text-slate-600 mb-1">Upload Event Photos (multiple allowed)</label>
          <input key={fileKey} type="file" accept="image/*" multiple onChange={(e) => setFiles(Array.from(e.target.files || []))} className="file-input" />
        </div>
        <button type="submit" className="btn-primary !py-2 font-bold">Save Event</button>
      </form>

      {data.glimpses.length === 0 ? (
        <p className="text-xs text-slate-400">No events added yet.</p>
      ) : (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {data.glimpses.map((g) => (
            <div key={g.id} className="card p-4 space-y-2">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <h4 className="font-bold text-sm text-slate-900">{g.eventTitle}</h4>
                  <p className="text-[11px] text-slate-500">{g.committeePeriod} • {g.eventDate} • {g.imageUrls.length} photos</p>
                </div>
                <div className="flex gap-2">
                  <button onClick={() => edit(g)} className="text-xs text-brand-700 font-semibold hover:underline">Edit</button>
                  <button onClick={() => remove(g.id)} className="text-xs text-red-600 font-semibold hover:underline">Del</button>
                </div>
              </div>
              <p className="text-xs text-slate-600 line-clamp-2">{g.description}</p>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
