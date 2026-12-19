import { route, readJson, bad, str, HttpError } from '@/lib/http';
import { db, check } from '@/lib/supabase';
import { hashPassword, requireRole } from '@/lib/auth';
import { getMemberRow, profileToColumns } from '@/lib/data';

const STATUSES = ['Pending', 'Approved', 'Rejected', 'Expired'];

/** Admin edits any member field (adminUpdateMember). Approving without an ID triggers ID generation in the DB. */
export const PATCH = route<{ id: string }>(async (req, { id }) => {
  await requireRole('admin');
  const data = await readJson<Record<string, unknown>>(req);
  const row = await getMemberRow(id);
  if (!row) throw new HttpError(404, 'Member not found.');

  const update: Record<string, unknown> = profileToColumns(data);
  if (data.fullName !== undefined && !str(data.fullName)) throw bad('Full Name cannot be empty.');
  if (data.membershipId !== undefined) update.membership_id = str(data.membershipId) || null;
  if (data.committeePeriod !== undefined) update.committee_period = str(data.committeePeriod);
  if (data.membershipStatus !== undefined) {
    const st = str(data.membershipStatus);
    if (!STATUSES.includes(st)) throw bad('Invalid status.');
    update.approval_status = st;
  }
  const np = str(data.newPassword);
  if (np) {
    if (np.length < 4) throw bad('New password must be at least 4 characters.');
    update.password_hash = await hashPassword(np);
  }

  const res = await db().from('members').update(update).eq('id', id).select('membership_id').single();
  if (res.error?.code === '23505') throw bad('That Membership ID is already used by another member.');
  check(res);
  return { success: true, message: 'Member record updated.' };
});

export const DELETE = route<{ id: string }>(async (_req, { id }) => {
  await requireRole('admin');
  check(await db().from('members').delete().eq('id', id));
  return { success: true, message: 'Member deleted.' };
});
