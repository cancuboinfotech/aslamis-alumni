import { route, readForm, bad, HttpError } from '@/lib/http';
import { db, check } from '@/lib/supabase';
import { requireRole } from '@/lib/auth';
import { uploadFile } from '@/lib/storage';
import { getMemberRow, rowToMember } from '@/lib/data';
import { EDITABLE_KEYS } from '@/lib/fields';

/** Member proposes profile changes for Admin approval (submitMemberEditRequest). */
export const POST = route(async (req) => {
  const s = await requireRole('member');
  const { data: changes, file } = await readForm<Record<string, unknown>>(req);
  const row = await getMemberRow(s.sub);
  if (!row) throw new HttpError(404, 'Member record not found.');
  const current = rowToMember(row);

  const proposed: Record<string, string> = {};
  for (const k of EDITABLE_KEYS) {
    if (changes[k] === undefined) continue;
    let next = String(changes[k] ?? '').trim();
    if (k === 'batchMode') next = next.toUpperCase();
    if (next !== String(current[k] || '').trim()) proposed[k] = next;
  }
  if (file) proposed.photoUrl = await uploadFile(file, 'members', proposed.fullName || current.fullName);
  if (!Object.keys(proposed).length) throw bad('No changes detected.');

  check(
    await db().from('members').update({ edit_request_status: 'Pending', pending_edit: proposed }).eq('id', row.id),
  );
  return { success: true, message: 'Your edit request has been submitted for Admin approval.' };
});
