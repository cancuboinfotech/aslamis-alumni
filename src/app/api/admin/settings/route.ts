import { route, readJson, bad, str } from '@/lib/http';
import { hashPassword, requireRole } from '@/lib/auth';
import { setSettings } from '@/lib/data';

/** Save organisation settings (saveSettings). Only keys present in the body change. */
export const PUT = route(async (req) => {
  await requireRole('admin');
  const s = await readJson<Record<string, unknown>>(req);
  const out: Record<string, string> = {};
  if (s.organizationName !== undefined) out.OrganizationName = str(s.organizationName);
  if (s.mission !== undefined) out.Mission = str(s.mission);
  if (s.vision !== undefined) out.Vision = str(s.vision);
  if (s.currentCommitteePeriod !== undefined) out.CurrentCommitteePeriod = str(s.currentCommitteePeriod);
  if (s.membershipEnabled !== undefined) out.MembershipEnabled = s.membershipEnabled ? 'TRUE' : 'FALSE';
  if (s.logoUrl !== undefined) out.LogoUrl = str(s.logoUrl);
  if (str(s.adminUsername)) out.AdminUsername = str(s.adminUsername);
  const np = str(s.newAdminPassword);
  if (np) {
    if (np.length < 8) throw bad('Admin password must be at least 8 characters.');
    out.AdminPasswordHash = await hashPassword(np);
  }
  await setSettings(out);
  return { success: true, message: 'Settings saved successfully.' };
});
