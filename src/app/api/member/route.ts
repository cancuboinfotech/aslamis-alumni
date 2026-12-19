import { route, HttpError } from '@/lib/http';
import { requireRole } from '@/lib/auth';
import { getMemberRow, getSettingsMap, rowToMember, toPublicSettings } from '@/lib/data';
import type { MemberDashboard } from '@/lib/types';

/** Member dashboard data (getMemberDashboardData). */
export const GET = route(async (): Promise<MemberDashboard> => {
  const s = await requireRole('member');
  const row = await getMemberRow(s.sub);
  if (!row) throw new HttpError(404, 'Member record not found.');
  return { member: rowToMember(row, true), settings: toPublicSettings(await getSettingsMap()) };
});
