import type { Metadata, Viewport } from 'next';
import { Inter, Noto_Sans_Malayalam } from 'next/font/google';
import './globals.css';
import Nav from '@/components/Nav';
import { getPublicSettingsSafe } from '@/lib/data';

export const dynamic = 'force-dynamic';

const inter = Inter({ subsets: ['latin'], variable: '--font-inter' });
const malayalam = Noto_Sans_Malayalam({ subsets: ['malayalam'], weight: ['400', '500', '600', '700'], variable: '--font-malayalam' });

export const metadata: Metadata = {
  title: 'ASLAMIS ALUMNI ASSOCIATION',
  description: 'Official alumni network portal of the ASLAMIS Alumni Association.',
};
export const viewport: Viewport = { width: 'device-width', initialScale: 1 };

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const s = await getPublicSettingsSafe();
  return (
    <html lang="en" className={`${inter.variable} ${malayalam.variable}`}>
      <body className="min-h-screen flex flex-col font-sans">
        <Nav orgName={s.organizationName} period={s.currentCommitteePeriod} logoUrl={s.logoDisplayUrl} />
        <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-6">{children}</main>
        <footer className="bg-white border-t border-slate-200 mt-12 no-print">
          <div className="max-w-7xl mx-auto px-4 py-5 text-center text-xs text-slate-500">
            &copy; {new Date().getFullYear()}{' '}
            <span className="font-semibold text-slate-700">{s.organizationName}</span>. All rights reserved.
          </div>
        </footer>
      </body>
    </html>
  );
}
