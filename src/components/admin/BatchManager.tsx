'use client';
import { useState } from 'react';
import { api, confirmBox } from '@/lib/client';
import { BATCH_MODES } from '@/lib/fields';
import type { PanelProps } from './AdminDashboard';

/** Replaces the BATCH_CODE and Alumni_Directory sheet tabs. */
export default function BatchManager({ data, mutate }: PanelProps) {
  const [b, setB] = useState({ batchMode: 'OFFLINE', academicYear: '', batchCode: '', prefix: '' });
  const [dir, setDir] = useState({ batchMode: 'OFFLINE', academicYear: '', names: '' });
  const [filter, setFilter] = useState('');

  async function saveBatch(e: React.FormEvent) {
    e.preventDefault();
    if (await mutate('Saving batch code...', () => api('/api/admin/batch-codes', { json: b }))) {
      setB({ ...b, academicYear: '', batchCode: '', prefix: '' });
    }
  }
  async function addNames(e: React.FormEvent) {
    e.preventDefault();
    if (await mutate('Adding names...', () => api('/api/admin/alumni', { json: dir }))) setDir({ ...dir, names: '' });
  }
  const del = async (url: string, what: string) => {
    if (await confirmBox(`Delete this ${what}?`, { danger: true, confirm: 'Delete' })) {
      mutate('Deleting...', () => api(url, { method: 'DELETE' }));
    }
  };

  const needle = filter.trim().toLowerCase();
  const alumni = data.alumniDirectory
    .filter((a) => !needle || [a.fullName, a.academicYear, a.batchMode, a.admissionNumber].some((v) => String(v || '').toLowerCase().includes(needle)))
    .sort((x, y) => y.academicYear.localeCompare(x.academicYear) || x.fullName.localeCompare(y.fullName));
  const inp = 'input !py-2';

  return (
    <div className="grid lg:grid-cols-2 gap-5 items-start">
      <div className="card p-5 space-y-4">
        <div>
          <h3 className="font-bold text-slate-900">Batch Codes</h3>
          <p className="text-xs text-slate-500">
            Auto-fills the Batch Code on the form. <strong>Prefix</strong> builds Membership IDs (prefix + 01, 02...). Blank prefix uses the Batch Code.
          </p>
        </div>
        <form onSubmit={saveBatch} className="grid grid-cols-2 gap-2">
          <select value={b.batchMode} onChange={(e) => setB({ ...b, batchMode: e.target.value })} className={inp}>
            {BATCH_MODES.map((m) => <option key={m}>{m}</option>)}
          </select>
          <input required value={b.academicYear} onChange={(e) => setB({ ...b, academicYear: e.target.value })} placeholder="Academic Year (e.g. 2018-2019)" className={inp} />
          <input value={b.batchCode} onChange={(e) => setB({ ...b, batchCode: e.target.value })} placeholder="Batch Code" className={inp} />
          <input value={b.prefix} onChange={(e) => setB({ ...b, prefix: e.target.value })} placeholder="ID Prefix (e.g. ASL-OF18-)" className={inp} />
          <button type="submit" className="btn-primary !py-2 col-span-2">Save Batch Code</button>
        </form>
        <div className="overflow-x-auto">
          <table className="w-full text-xs text-left">
            <thead className="text-slate-400 uppercase">
              <tr><th className="py-1">Mode</th><th>Year</th><th>Code</th><th>Prefix</th><th></th></tr>
            </thead>
            <tbody>
              {data.batchCodes.map((x) => (
                <tr key={x.id} className="border-t border-slate-100">
                  <td className="py-2">{x.batchMode}</td>
                  <td>{x.academicYear}</td>
                  <td className="font-mono">{x.batchCode}</td>
                  <td className="font-mono">{x.prefix}</td>
                  <td className="text-right space-x-2 whitespace-nowrap">
                    <button onClick={() => setB({ batchMode: x.batchMode, academicYear: x.academicYear, batchCode: x.batchCode, prefix: x.prefix })} className="text-brand-700 font-semibold hover:underline">Edit</button>
                    <button onClick={() => del(`/api/admin/batch-codes/${x.id}`, 'batch code')} className="text-red-600 font-semibold hover:underline">Del</button>
                  </td>
                </tr>
              ))}
              {!data.batchCodes.length && <tr><td colSpan={5} className="py-4 text-center text-slate-400">No batch codes yet.</td></tr>}
            </tbody>
          </table>
        </div>
      </div>

      <div className="card p-5 space-y-4">
        <div>
          <h3 className="font-bold text-slate-900">Alumni Directory</h3>
          <p className="text-xs text-slate-500">Names offered in the application form&apos;s Full Name dropdown. Admission Number is filled automatically on approval.</p>
        </div>
        <form onSubmit={addNames} className="space-y-2">
          <div className="grid grid-cols-2 gap-2">
            <select value={dir.batchMode} onChange={(e) => setDir({ ...dir, batchMode: e.target.value })} className={inp}>
              {BATCH_MODES.map((m) => <option key={m}>{m}</option>)}
            </select>
            <input required value={dir.academicYear} onChange={(e) => setDir({ ...dir, academicYear: e.target.value })} placeholder="Academic Year" className={inp} />
          </div>
          <textarea required rows={4} value={dir.names} onChange={(e) => setDir({ ...dir, names: e.target.value })} placeholder={'Paste names, one per line'} className={inp} />
          <button type="submit" className="btn-primary !py-2 w-full">Add Names</button>
        </form>
        <input value={filter} onChange={(e) => setFilter(e.target.value)} placeholder={`Search ${data.alumniDirectory.length} names...`} className={inp} />
        <div className="max-h-96 overflow-y-auto">
          <table className="w-full text-xs text-left">
            <tbody>
              {alumni.slice(0, 300).map((a) => (
                <tr key={a.id} className="border-t border-slate-100">
                  <td className="py-1.5 font-medium text-slate-800">{a.fullName}</td>
                  <td className="text-slate-500">{a.batchMode} {a.academicYear}</td>
                  <td className="font-mono text-brand-800">{a.admissionNumber}</td>
                  <td className="text-right"><button onClick={() => del(`/api/admin/alumni/${a.id}`, 'name')} className="text-red-600 font-semibold hover:underline">Del</button></td>
                </tr>
              ))}
            </tbody>
          </table>
          {alumni.length > 300 && <p className="text-[11px] text-slate-400 text-center py-2">Showing 300 of {alumni.length}. Refine your search.</p>}
        </div>
      </div>
    </div>
  );
}
