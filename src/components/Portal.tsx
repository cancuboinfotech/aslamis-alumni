'use client';
import { useEffect, useState } from 'react';
import { ShieldHalf } from 'lucide-react';
import MemberDashboard from './MemberDashboard';
import AdminDashboard from './admin/AdminDashboard';
import { AUTH_EVENT } from './Nav';
import { api, run, toast } from '@/lib/client';
import type { Member, PublicSettings, SessionInfo } from '@/lib/types';

type State =
  | { kind: 'loading' }
  | { kind: 'login' }
  | { kind: 'admin' }
  | { kind: 'member'; member: Member; settings: PublicSettings };

export default function Portal() {
  const [state, setState] = useState<State>({ kind: 'loading' });
  const [role, setRole] = useState<'member' | 'admin'>('member');
  const [id, setId] = useState('');
  const [pass, setPass] = useState('');

  useEffect(() => {
    api<SessionInfo>('/api/auth/session')
      .then((s) => {
        if (!s.valid) setState({ kind: 'login' });
        else if (s.role === 'admin') setState({ kind: 'admin' });
        else setState({ kind: 'member', member: s.member, settings: s.settings });
      })
      .catch(() => setState({ kind: 'login' }));
  }, []);

  const notify = () => window.dispatchEvent(new Event(AUTH_EVENT));

  async function handleLogin(e: React.FormEvent) {
    e.preventDefault();
    const res = await run(
      'Signing in...',
      () =>
        api<{ role: 'admin' | 'member'; member?: Member; settings?: PublicSettings }>('/api/auth/login', {
          json: { role, identifier: id, password: pass },
        }),
      'Login Failed',
    );
    if (!res) return;
    setPass('');
    notify();
    if (res.role === 'admin') setState({ kind: 'admin' });
    else setState({ kind: 'member', member: res.member!, settings: res.settings! });
    toast('success', 'Welcome back!');
  }

  async function logout() {
    await api('/api/auth/logout', { method: 'POST' }).catch(() => undefined);
    setState({ kind: 'login' });
    notify();
    toast('info', 'Logged out successfully.');
  }

  /** Called by dashboards when the server reports an expired session. */
  function expired() {
    setState({ kind: 'login' });
    notify();
  }

  if (state.kind === 'loading') {
    return <div className="py-20 text-center text-sm text-slate-500">Loading portal...</div>;
  }
  if (state.kind === 'admin') return <AdminDashboard onLogout={logout} onExpired={expired} />;
  if (state.kind === 'member') {
    return <MemberDashboard initial={state.member} initialSettings={state.settings} onLogout={logout} onExpired={expired} />;
  }

  const roleBtn = (r: 'member' | 'admin', label: string) => (
    <button
      type="button"
      onClick={() => setRole(r)}
      className={`py-2 rounded-lg text-sm font-semibold transition ${role === r ? 'bg-white text-brand-900 shadow-xs' : 'text-slate-600'}`}
    >
      {label}
    </button>
  );

  return (
    <div className="max-w-md mx-auto bg-white rounded-3xl border border-slate-200 p-7 shadow-sm space-y-6">
      <div className="text-center space-y-1">
        <div className="w-12 h-12 rounded-2xl bg-brand-900 text-gold-400 flex items-center justify-center mx-auto mb-2">
          <ShieldHalf size={22} />
        </div>
        <h2 className="text-2xl font-extrabold text-slate-900">Portal Login</h2>
        <p className="ml-label">മെമ്പർ / അഡ്മിൻ ലോഗിൻ</p>
      </div>
      <div className="grid grid-cols-2 gap-1 p-1 bg-slate-100 rounded-xl">
        {roleBtn('member', 'Member')}
        {roleBtn('admin', 'Admin')}
      </div>
      <form onSubmit={handleLogin} className="space-y-4">
        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-1">
            {role === 'admin' ? 'Admin Username' : 'Membership ID or Phone Number'}
          </label>
          <input required value={id} onChange={(e) => setId(e.target.value)} placeholder={role === 'admin' ? 'admin' : 'Membership ID or Phone'} className="input" autoComplete="username" />
        </div>
        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-1">Password / PIN</label>
          <input required type="password" value={pass} onChange={(e) => setPass(e.target.value)} placeholder="Enter password" className="input" autoComplete="current-password" />
        </div>
        <button type="submit" className="btn-primary w-full font-bold">Sign In</button>
      </form>
    </div>
  );
}
