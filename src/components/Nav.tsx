'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useState } from 'react';
import { IdCard, LogIn, Menu, ShieldCheck, X } from 'lucide-react';

export const AUTH_EVENT = 'aslamis-auth-changed';

const LINKS = [
  { href: '/', label: 'HOME' },
  { href: '/committee', label: 'COMMITTEE' },
  { href: '/membership', label: 'MEMBERSHIP' },
  { href: '/glimpses', label: 'GLIMPSES' },
];

export default function Nav({ orgName, period, logoUrl }: { orgName: string; period: string; logoUrl: string }) {
  const path = usePathname();
  const [open, setOpen] = useState(false);
  const [role, setRole] = useState<'' | 'admin' | 'member'>('');
  const [logoOk, setLogoOk] = useState(true);

  useEffect(() => {
    const load = () =>
      fetch('/api/auth/session', { cache: 'no-store' })
        .then((r) => r.json())
        .then((s) => setRole(s?.valid ? s.role : ''))
        .catch(() => setRole(''));
    load();
    window.addEventListener(AUTH_EVENT, load);
    return () => window.removeEventListener(AUTH_EVENT, load);
  }, []);

  useEffect(() => setOpen(false), [path]);

  const isActive = (href: string) => (href === '/' ? path === '/' : path.startsWith(href));
  const loginLabel = role === 'admin' ? 'ADMIN' : role === 'member' ? 'PORTAL' : 'LOGIN';
  const LoginIcon = role === 'admin' ? ShieldCheck : role === 'member' ? IdCard : LogIn;

  return (
    <header className="sticky top-0 z-40 bg-white/95 backdrop-blur border-b border-slate-200 shadow-xs no-print">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16">
          <Link href="/" className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-brand-900 text-gold-400 flex items-center justify-center font-extrabold text-lg shadow-sm overflow-hidden shrink-0">
              {logoUrl && logoOk ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={logoUrl} alt="Logo" className="w-full h-full object-cover" onError={() => setLogoOk(false)} />
              ) : (
                <span>A</span>
              )}
            </div>
            <div className="leading-tight">
              <div className="font-extrabold text-sm sm:text-base text-brand-900 tracking-tight uppercase">{orgName}</div>
              <div className="text-[11px] font-medium text-slate-500">Period: {period}</div>
            </div>
          </Link>

          <nav className="hidden md:flex items-center gap-1">
            {LINKS.map((l) => (
              <Link
                key={l.href}
                href={l.href}
                className={`px-3.5 py-2 rounded-lg text-sm transition ${
                  isActive(l.href) ? 'bg-brand-50 text-brand-800 font-bold' : 'font-medium text-slate-600 hover:bg-slate-100'
                }`}
              >
                {l.label}
              </Link>
            ))}
            <Link
              href="/login"
              className={`ml-2 px-4 py-2 rounded-lg text-sm font-semibold text-white transition shadow-sm inline-flex items-center gap-1.5 ${
                isActive('/login') ? 'bg-brand-950' : 'bg-brand-800 hover:bg-brand-900'
              }`}
            >
              <LoginIcon size={16} />
              {loginLabel}
            </Link>
          </nav>

          <button onClick={() => setOpen(!open)} className="md:hidden p-2 rounded-lg text-slate-600 hover:bg-slate-100" aria-label="Menu">
            {open ? <X size={22} /> : <Menu size={22} />}
          </button>
        </div>
      </div>

      {open && (
        <div className="md:hidden border-t border-slate-200 bg-white px-4 py-3 space-y-1 shadow-lg">
          {LINKS.map((l) => (
            <Link
              key={l.href}
              href={l.href}
              className={`block px-3 py-2.5 rounded-lg text-sm ${
                isActive(l.href) ? 'bg-brand-50 text-brand-800 font-bold' : 'font-medium text-slate-700 hover:bg-slate-100'
              }`}
            >
              {l.label}
            </Link>
          ))}
          <Link href="/login" className="block px-3 py-2.5 rounded-lg text-sm font-semibold bg-brand-800 text-white">
            {role === 'admin' ? 'ADMIN PORTAL' : role === 'member' ? 'MEMBER PORTAL' : 'LOGIN'}
          </Link>
        </div>
      )}
    </header>
  );
}
