import { route, readJson, bad, HttpError } from '@/lib/http';
import { db, check } from '@/lib/supabase';
import { requireRole } from '@/lib/auth';
import { getMemberRow, profileToColumns } from '@/lib/data';
import { EDITABLE_KEYS } from '@/lib/fields';

/** Approve (apply) or reject a member's pending edit request (reviewMemberEdit). */
export const POST = route<{ id: string }>(async (req, { id }) => {
  await requireRole('admin');
  const { action } = await readJson<{ action?: string }>(req);
  const row = await getMemberRow(id);
  if (!row) throw new HttpError(404, 'Invalid member.');

  if (action === 'approve') {
    const changes = row.pending_edit || {};
    check(
      await db()
        .from('members')
        .update({
          ...profileToColumns(changes, [...EDITABLE_KEYS, 'photoUrl']),
          edit_request_status: 'None',
          pending_edit: null,
        })
        .eq('id', id),
    );
    return { success: true, message: 'Edit request approved and applied.' };
  }
  if (action === 'reject') {
    check(await db().from('members').update({ edit_request_status: 'Rejected', pending_edit: null }).eq('id', id));
    return { success: true, message: 'Edit request rejected.' };
  }
  throw bad('Invalid action.');
});
