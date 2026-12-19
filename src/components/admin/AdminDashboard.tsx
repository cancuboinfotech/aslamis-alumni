'use client';
import { useCallback, useEffect, useState } from 'react';
import { LogOut, RotateCw } from 'lucide-react';
import { alertBox, api, hideLoader, showLoader, toast } from '@/lib/client';
import type { AdminDashboard as Data } from '@/lib/types';
import { SanctionQueue, EditApprovals } from './Queues';
import MembersTable from './MembersTable';
import CommitteeManager from './CommitteeManager';
import GlimpsesManager from './GlimpsesManager';
import BatchManager from './BatchManager';
import SettingsForm from './SettingsForm';

export type Mutate = (loaderMsg: string, fn: () => Promise<{ message: string }>) => Promise<boolean>;
export interface PanelProps {
  data: Data;
  mutate: Mutate;
}

const TABS = [
  ['sanctions', 'Sanction Queue'],
  ['edits', 'Edit Approvals'],
  ['members', 'All Members'],
  ['committees', 'Committee Manager'],
  ['glimpses', 'Glimpses Manager'],
  ['batches', 'Batches & Directory'],
  ['settings', 'Settings'],
] as const;
type Tab = (typeof TABS)[number][0];

export default function AdminDashboard({ onLogout, onExpired }: { onLogout: () => void; onExpired: () => void }) {
  const [data, setData] = useState<Data | null>(null);
  const [tab, setTab] = useState<Tab>('sanctions');

  const handleErr = useCallback(
    (e: unknown) => {
      const status = (e as { status?: number }).status;
      if (status === 401 || status === 403) onExpired();
      alertBox('Admin Error', e instanceof Error ? e.message : String(e));
    },
    [onExpired],
  );

  const load = useCallback(
    async (withLoader = true) => {
      if (withLoader) showLoader('Loading Admin Console...');
      try {
        setData(await api<Data>('/api/admin'));
        if (withLoader) hideLoader();
      } catch (e) {
        hideLoader();
        handleErr(e);
      }
    },
    [handleErr],
  );

  useEffect(() => {
    load();
  }, [load]);

  const mutate: Mutate = async (msg, fn) => {
    showLoader(msg);
    try {
      const r = await fn();
      await load(false);
      hideLoader();
      toast('success', r.message);
      return true;
    } catch (e) {
      hideLoader();
      handleErr(e);
      return false;
    }
  };

  const toggleGate = () =>
    data &&
    mutate('Updating membership gate...', () =>
      api('/api/admin/settings', { method: 'PUT', json: { membershipEnabled: !data.settings.membershipEnabled } }),
    );

  const open = data?.settings.membershipEnabled;

  return (
    <div className="space-y-6">
      <div className="bg-brand-950 text-white rounded-2xl p-5 flex flex-wrap items-center justify-between gap-4 shadow-md">
        <div>
          <span className="text-[11px] uppercase tracking-wider text-gold-400 font-bold">Administrator Console</span>
          <h2 className="text-xl font-extrabold">ASLAMIS Management Portal</h2>
        </div>
        <div className="flex gap-2">
          <button onClick={() => load()} className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white/10 hover:bg-white/20 text-xs font-semibold">
            <RotateCw size={13} /> Refresh Data
          </button>
          <button onClick={onLogout} className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-red-600 hover:bg-red-700 text-xs font-bold">
            <LogOut size={13} /> Logout
          </button>
        </div>
      </div>

      {!data ? (
        <div className="py-16 text-center text-sm text-slate-500">Loading...</div>
      ) : (
        <>
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
            <Kpi label="Total Members" value={data.allMembers.length} cls="text-slate-900" />
            <Kpi label="Pending Sanctions" value={data.pendingApplications.length} cls="text-amber-600" />
            <Kpi label="Pending Edit Requests" value={data.pendingEdits.length} cls="text-blue-600" />
            <div className="bg-white rounded-2xl p-4 border border-slate-200 flex items-center justify-between">
              <div>
                <div className="text-xs text-slate-500">Membership Form</div>
                <div className={`text-sm font-extrabold mt-1 ${open ? 'text-emerald-700' : 'text-red-600'}`}>{open ? 'OPEN' : 'CLOSED'}</div>
              </div>
              <button onClick={toggleGate} className="px-3 py-1.5 rounded-lg text-xs font-bold bg-slate-100 text-slate-800 hover:bg-slate-200">Toggle</button>
            </div>
          </div>

          <div className="flex gap-2 overflow-x-auto no-scrollbar pb-1">
            {TABS.map(([t, label]) => (
              <button
                key={t}
                onClick={() => setTab(t)}
                className={`px-4 py-2 rounded-xl text-sm font-semibold whitespace-nowrap ${
                  tab === t ? 'bg-brand-800 text-white' : 'bg-white border border-slate-200 text-slate-600'
                }`}
              >
                {label}
                {t === 'sanctions' && data.pendingApplications.length > 0 && ` (${data.pendingApplications.length})`}
                {t === 'edits' && data.pendingEdits.length > 0 && ` (${data.pendingEdits.length})`}
              </button>
            ))}
          </div>

          {tab === 'sanctions' && <SanctionQueue data={data} mutate={mutate} />}
          {tab === 'edits' && <EditApprovals data={data} mutate={mutate} />}
          {tab === 'members' && <MembersTable data={data} mutate={mutate} />}
          {tab === 'committees' && <CommitteeManager data={data} mutate={mutate} />}
          {tab === 'glimpses' && <GlimpsesManager data={data} mutate={mutate} />}
          {tab === 'batches' && <BatchManager data={data} mutate={mutate} />}
          {tab === 'settings' && <SettingsForm data={data} mutate={mutate} />}
        </>
      )}
    </div>
  );
}

function Kpi({ label, value, cls }: { label: string; value: number; cls: string }) {
  return (
    <div className="bg-white rounded-2xl p-4 border border-slate-200">
      <div className="text-xs text-slate-500">{label}</div>
      <div className={`text-2xl font-extrabold mt-1 ${cls}`}>{value}</div>
    </div>
  );
}
