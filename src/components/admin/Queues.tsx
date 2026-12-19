'use client';
import { Check, X } from 'lucide-react';
import Avatar from '../Avatar';
import { api, confirmBox } from '@/lib/client';
import { FIELD_LABELS, type ProfileKey } from '@/lib/fields';
import type { PanelProps } from './AdminDashboard';

export function SanctionQueue({ data, mutate }: PanelProps) {
  const list = data.pendingApplications;

  async function sanction(id: string, action: 'approve' | 'reject') {
    const ok = await confirmBox(action === 'approve' ? 'Sanction this member?' : 'Reject this application?', {
      danger: action === 'reject',
      confirm: action === 'approve' ? 'Yes, Approve' : 'Yes, Reject',
    });
    if (ok) mutate('Updating status...', () => api(`/api/admin/members/${id}/sanction`, { json: { action } }));
  }

  if (!list.length) return <div className="empty-box !p-8">No pending membership applications.</div>;
  return (
    <div className="space-y-4">
      {list.map((m) => (
        <div key={m.id} className="card p-5 space-y-3">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="flex items-center gap-3">
              <Avatar
                src={m.photoDisplayUrl}
                name={m.fullName}
                className="w-12 h-12 rounded-xl object-cover border"
                fallbackClassName="w-12 h-12 rounded-xl bg-brand-100 text-brand-900 font-bold flex items-center justify-center"
              />
              <div>
                <h4 className="font-bold text-slate-900">{m.fullName}</h4>
                <div className="text-xs text-slate-500">
                  {m.phone} • {[m.batchMode, m.academicYear, m.batchCode].filter(Boolean).join(' / ')} • {m.applicationType}
                  {m.membershipId && <> • <span className="font-mono">{m.membershipId}</span></>}
                </div>
              </div>
            </div>
            <div className="flex gap-2">
              <button onClick={() => sanction(m.id, 'approve')} className="inline-flex items-center gap-1 px-4 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold">
                <Check size={13} /> Sanction
              </button>
              <button onClick={() => sanction(m.id, 'reject')} className="inline-flex items-center gap-1 px-4 py-1.5 rounded-xl bg-red-50 hover:bg-red-100 text-red-700 text-xs font-bold">
                <X size={13} /> Reject
              </button>
            </div>
          </div>
          <div className="grid sm:grid-cols-3 gap-2 text-xs text-slate-600 bg-slate-50 rounded-xl p-3">
            <div><strong>Secular:</strong> {m.secularQualification}</div>
            <div><strong>Religious:</strong> {m.religiousQualification}</div>
            <div><strong>Profession:</strong> {[m.jobTitle, m.professionSector].filter(Boolean).join(' / ')}</div>
            <div><strong>Workplace:</strong> {m.workplaceLocation}</div>
            <div><strong>Address:</strong> {m.address}</div>
            <div>
              {m.photoUrl ? (
                <a href={m.photoUrl} target="_blank" rel="noreferrer" className="text-brand-700 font-semibold underline">View Uploaded File</a>
              ) : (
                'No file uploaded'
              )}
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}

export function EditApprovals({ data, mutate }: PanelProps) {
  const list = data.pendingEdits;
  const review = (id: string, action: 'approve' | 'reject') =>
    mutate('Processing edit request...', () => api(`/api/admin/members/${id}/edit-review`, { json: { action } }));

  if (!list.length) return <div className="empty-box !p-8">No pending member edit requests.</div>;
  return (
    <div className="space-y-4">
      {list.map((m) => (
        <div key={m.id} className="card p-5 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h4 className="font-bold text-slate-900">
                {m.fullName} <span className="text-xs font-mono text-slate-500">({m.membershipId || 'no ID'})</span>
              </h4>
              <p className="text-xs text-slate-500">Requested side-by-side profile changes</p>
            </div>
            <div className="flex gap-2">
              <button onClick={() => review(m.id, 'approve')} className="px-4 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold">Approve &amp; Apply</button>
              <button onClick={() => review(m.id, 'reject')} className="px-4 py-1.5 rounded-xl bg-red-50 hover:bg-red-100 text-red-700 text-xs font-bold">Reject</button>
            </div>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-xs text-left">
              <thead className="text-slate-400 uppercase">
                <tr><th className="pb-1">Field</th><th className="pb-1">Current Value</th><th className="pb-1">Requested Change</th></tr>
              </thead>
              <tbody>
                {Object.entries(m.pendingEdit || {}).map(([k, v]) => (
                  <tr key={k} className="border-t border-slate-100">
                    <td className="py-2 pr-3 font-semibold text-slate-700">{FIELD_LABELS[k as ProfileKey] || k}</td>
                    <td className="py-2 pr-3 text-slate-500">{(m as unknown as Record<string, string>)[k] || '—'}</td>
                    <td className="py-2 text-emerald-700 font-semibold">
                      {k === 'photoUrl' ? <a href={v} target="_blank" rel="noreferrer" className="underline">New file</a> : v || '(cleared)'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      ))}
    </div>
  );
}
