import { route } from '@/lib/http';
import { getSession } from '@/lib/auth';
import { getMemberRow, getSettingsMap, rowToMember, toPublicSettings } from '@/lib/data';
import type { SessionInfo } from '@/lib/types';

/** Restores a logged-in session on page load (verifySession). */
export const GET = route(async (): Promise<SessionInfo> => {
  const s = await getSession();
  if (!s) return { valid: false };
  if (s.role === 'admin') return { valid: true, role: 'admin', username: s.sub };
  const row = await getMemberRow(s.sub);
  if (!row) return { valid: false };
  return { valid: true, role: 'member', member: rowToMember(row, true), settings: toPublicSettings(await getSettingsMap()) };
});
