'use client';
import { useState } from 'react';
import { X } from 'lucide-react';
import ProfileFields, { pickProfile, type ProfileValues } from '../ProfileFields';
import { api, confirmBox } from '@/lib/client';
import { statusClasses } from '@/lib/utils';
import type { Member } from '@/lib/types';
import type { PanelProps } from './AdminDashboard';

const STATUSES = ['Pending', 'Approved', 'Rejected', 'Expired'];

export default function MembersTable({ data, mutate }: PanelProps) {
  const [q, setQ] = useState('');
  const [status, setStatus] = useState('');
  const [editing, setEditing] = useState<Member | null>(null);

  const needle = q.trim().toLowerCase();
  const list = data.allMembers.filter((m) => {
    if (status && m.membershipStatus !== status) return false;
    if (!needle) return true;
    return [m.fullName, m.membershipId, m.phone, m.workplaceLocation, m.committeePeriod].some((v) =>
      String(v || '').toLowerCase().includes(needle),
    );
  });

  async function remove(m: Member) {
    const ok = await confirmBox('Delete member record?', {
      text: `This permanently removes ${m.fullName} from the database.`,
      danger: true,
      confirm: 'Delete',
    });
    if (ok) mutate('Deleting...', () => api(`/api/admin/members/${m.id}`, { method: 'DELETE' }));
  }

  function exportCsv() {
    const cols: (keyof Member)[] = [
      'timestamp', 'membershipStatus', 'membershipId', 'batchMode', 'academicYear', 'batchCode', 'fullName', 'dob', 'age',
      'address', 'phone', 'secularQualification', 'secularDetails', 'religiousQualification', 'religiousInstitution',
      'professionSector', 'jobTitle', 'workplaceLocation', 'maritalStatus', 'familyDetails', 'orgRole', 'orgRoleDetails',
      'previousResponsibilities', 'photoUrl', 'committeePeriod', 'applicationType', 'editRequestStatus', 'lastUpdated',
    ];
    const cell = (v: unknown) => `"${String(v ?? '').replace(/"/g, '""')}"`;
    const csv = [cols.join(','), ...list.map((m) => cols.map((c) => cell(m[c])).join(','))].join('\r\n');
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob(['\ufeff' + csv], { type: 'text/csv;charset=utf-8' }));
    a.download = `aslamis-members-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
  }

  return (
    <div className="space-y-4">
      <div className="card p-4 flex flex-col sm:flex-row gap-3 justify-between">
        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search name, ID, phone, workplace..." className="input !py-2 sm:!w-80" />
        <div className="flex gap-2">
          <select value={status} onChange={(e) => setStatus(e.target.value)} className="input !py-2 !w-auto">
            <option value="">All Statuses</option>
            {STATUSES.map((s) => <option key={s}>{s}</option>)}
          </select>
          <button onClick={exportCsv} className="btn-ghost whitespace-nowrap">Export CSV</button>
        </div>
      </div>
      <div className="card overflow-x-auto">
        <table className="w-full text-left text-sm min-w-[720px]">
          <thead className="bg-slate-50 border-b border-slate-200 text-xs uppercase text-slate-500">
            <tr>
              <th className="px-4 py-3">Member</th>
              <th className="px-4 py-3">ID / Period</th>
              <th className="px-4 py-3">Phone</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {list.length === 0 && (
              <tr><td colSpan={5} className="px-4 py-8 text-center text-slate-400">No members found.</td></tr>
            )}
            {list.map((m) => (
              <tr key={m.id} className="hover:bg-slate-50">
                <td className="px-4 py-3 font-semibold text-slate-900">{m.fullName}</td>
                <td className="px-4 py-3">
                  <div className="font-mono text-xs">{m.membershipId || '—'}</div>
                  <div className="text-[11px] text-slate-400">{m.committeePeriod}</div>
                </td>
                <td className="px-4 py-3 text-xs">{m.phone}</td>
                <td className="px-4 py-3">
                  <span className={`text-xs font-bold px-2 py-0.5 rounded-full ${statusClasses(m.membershipStatus)}`}>{m.membershipStatus}</span>
                </td>
                <td className="px-4 py-3 text-right space-x-1 whitespace-nowrap">
                  <button onClick={() => setEditing(m)} className="px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold">Edit</button>
                  <button onClick={() => remove(m)} className="px-2.5 py-1 rounded-lg bg-red-50 hover:bg-red-100 text-red-700 text-xs font-semibold">Delete</button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {editing && <EditModal member={editing} onClose={() => setEditing(null)} mutate={mutate} />}
    </div>
  );
}

function EditModal({ member, onClose, mutate }: { member: Member; onClose: () => void; mutate: PanelProps['mutate'] }) {
  const [profile, setProfile] = useState<ProfileValues>(() => pickProfile(member));
  const [extra, setExtra] = useState({
    membershipId: member.membershipId,
    committeePeriod: member.committeePeriod,
    membershipStatus: member.membershipStatus as string,
    newPassword: '',
  });

  async function save(e: React.FormEvent) {
    e.preventDefault();
    const ok = await mutate('Saving member...', () =>
      api(`/api/admin/members/${member.id}`, { method: 'PATCH', json: { ...profile, ...extra } }),
    );
    if (ok) onClose();
  }

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/60 flex items-start justify-center p-4 overflow-y-auto">
      <div className="bg-white rounded-2xl shadow-2xl max-w-3xl w-full p-6 my-8 space-y-4">
        <div className="flex items-center justify-between border-b pb-3">
          <h3 className="text-lg font-extrabold text-slate-900">Edit Member Record</h3>
          <button onClick={onClose} className="text-slate-400 hover:text-slate-700" aria-label="Close"><X /></button>
        </div>
        <form onSubmit={save} className="space-y-4">
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3 text-sm">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Membership ID</label>
              <input value={extra.membershipId} onChange={(e) => setExtra({ ...extra, membershipId: e.target.value })} placeholder="Blank = auto on approval" className="input !py-2" />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Committee Period</label>
              <input value={extra.committeePeriod} onChange={(e) => setExtra({ ...extra, committeePeriod: e.target.value })} className="input !py-2" />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Status</label>
              <select value={extra.membershipStatus} onChange={(e) => setExtra({ ...extra, membershipStatus: e.target.value })} className="input !py-2">
                {STATUSES.map((s) => <option key={s}>{s}</option>)}
              </select>
            </div>
            <ProfileFields values={profile} onChange={(k, v) => setProfile((p) => ({ ...p, [k]: v }))} />
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Reset Member Password</label>
              <input type="password" value={extra.newPassword} onChange={(e) => setExtra({ ...extra, newPassword: e.target.value })} placeholder="Optional new password" className="input !py-2" autoComplete="new-password" />
            </div>
          </div>
          <div className="pt-3 border-t flex justify-end gap-2">
            <button type="button" onClick={onClose} className="px-4 py-2 rounded-xl border border-slate-300 text-sm font-semibold">Cancel</button>
            <button type="submit" className="btn-primary font-bold">Save Changes</button>
          </div>
        </form>
      </div>
    </div>
  );
}
