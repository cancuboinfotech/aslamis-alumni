'use client';
import { useState } from 'react';
import { api } from '@/lib/client';
import type { PanelProps } from './AdminDashboard';

export default function SettingsForm({ data, mutate }: PanelProps) {
  const s = data.settings;
  const [f, setF] = useState({
    organizationName: s.organizationName,
    currentCommitteePeriod: s.currentCommitteePeriod,
    logoUrl: s.logoUrl,
    mission: s.mission,
    vision: s.vision,
    adminUsername: s.adminUsername,
    newAdminPassword: '',
    membershipEnabled: s.membershipEnabled,
  });

  async function save(e: React.FormEvent) {
    e.preventDefault();
    if (await mutate('Saving settings...', () => api('/api/admin/settings', { method: 'PUT', json: f }))) {
      setF((x) => ({ ...x, newAdminPassword: '' }));
    }
  }

  const label = 'block text-xs font-semibold text-slate-700 mb-1';
  const inp = 'input !py-2';
  return (
    <form onSubmit={save} className="card p-6 space-y-4 max-w-3xl">
      <h3 className="text-lg font-bold text-slate-900">Organization &amp; App Settings</h3>
      <div className="grid sm:grid-cols-2 gap-4">
        <div>
          <label className={label}>Organization Name</label>
          <input value={f.organizationName} onChange={(e) => setF({ ...f, organizationName: e.target.value })} className={inp} />
        </div>
        <div>
          <label className={label}>Active Committee Period</label>
          <input value={f.currentCommitteePeriod} onChange={(e) => setF({ ...f, currentCommitteePeriod: e.target.value })} placeholder="2026-2027" className={inp} />
        </div>
        <div className="sm:col-span-2">
          <label className={label}>Logo URL (Google Drive links supported)</label>
          <input type="url" value={f.logoUrl} onChange={(e) => setF({ ...f, logoUrl: e.target.value })} className={inp} />
        </div>
        <div className="sm:col-span-2">
          <label className={label}>Mission</label>
          <textarea rows={3} value={f.mission} onChange={(e) => setF({ ...f, mission: e.target.value })} className={inp} />
        </div>
        <div className="sm:col-span-2">
          <label className={label}>Vision</label>
          <textarea rows={3} value={f.vision} onChange={(e) => setF({ ...f, vision: e.target.value })} className={inp} />
        </div>
        <div>
          <label className={label}>Admin Username</label>
          <input value={f.adminUsername} onChange={(e) => setF({ ...f, adminUsername: e.target.value })} className={inp} autoComplete="username" />
        </div>
        <div>
          <label className={label}>New Admin Password (leave blank to keep)</label>
          <input type="password" minLength={8} value={f.newAdminPassword} onChange={(e) => setF({ ...f, newAdminPassword: e.target.value })} className={inp} autoComplete="new-password" />
        </div>
        <label className="sm:col-span-2 inline-flex items-center gap-3 cursor-pointer">
          <input type="checkbox" checked={f.membershipEnabled} onChange={(e) => setF({ ...f, membershipEnabled: e.target.checked })} className="w-5 h-5 accent-brand-700" />
          <span className="text-sm font-semibold text-slate-800">Enable Membership Registration &amp; Renewal Form</span>
        </label>
      </div>
      <button type="submit" className="btn-primary font-bold">Save Settings</button>
    </form>
  );
}
