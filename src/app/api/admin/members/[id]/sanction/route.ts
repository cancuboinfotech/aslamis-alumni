import { route, readJson, bad, HttpError } from '@/lib/http';
import { db, check } from '@/lib/supabase';
import { requireRole } from '@/lib/auth';

/** Approve / reject an application (sanctionMember). */
export const POST = route<{ id: string }>(async (req, { id }) => {
  await requireRole('admin');
  const { action } = await readJson<{ action?: string }>(req);
  if (action !== 'approve' && action !== 'reject') throw bad('Invalid action.');

  const status = action === 'approve' ? 'Approved' : 'Rejected';
  const rows = check(
    await db().from('members').update({ approval_status: status }).eq('id', id).select('membership_id'),
  ) as { membership_id: string | null }[];
  if (!rows?.length) throw new HttpError(404, 'Invalid member.');

  if (action === 'approve') {
    const membershipId = rows[0].membership_id || '';
    return { success: true, membershipId, message: 'Approved & synced! Membership ID: ' + membershipId };
  }
  return { success: true, message: 'Application rejected.' };
});
