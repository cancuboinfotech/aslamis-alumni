import { route } from '@/lib/http';
import { requireRole } from '@/lib/auth';
import {
  getAllMemberRows, getSettingsMap, readAlumniDirectory, readBatchCodes, readCommittees, readGlimpses,
  rowToMember, toAdminSettings,
} from '@/lib/data';
import type { AdminDashboard } from '@/lib/types';

/** Admin console data (getAdminDashboardData). */
export const GET = route(async (): Promise<AdminDashboard> => {
  await requireRole('admin');
  const [settingsMap, rows, committees, glimpses, batchCodes, alumniDirectory] = await Promise.all([
    getSettingsMap(), getAllMemberRows(), readCommittees(), readGlimpses(), readBatchCodes(), readAlumniDirectory(true),
  ]);
  const allMembers = rows
    .filter((r) => r.full_name)
    .sort((a, b) => a.created_at.localeCompare(b.created_at))
    .map((r) => rowToMember(r, true));
  return {
    settings: toAdminSettings(settingsMap),
    allMembers,
    pendingApplications: allMembers.filter((m) => m.membershipStatus === 'Pending'),
    pendingEdits: allMembers.filter((m) => m.editRequestStatus === 'Pending' && m.pendingEdit),
    committees,
    glimpses,
    batchCodes,
    alumniDirectory,
  };
});
