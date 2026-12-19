import { route, readForm, bad, str } from '@/lib/http';
import { db, check } from '@/lib/supabase';
import { requireRole } from '@/lib/auth';
import { uploadFile } from '@/lib/storage';

/** Add or update a committee member (saveCommitteeMember). */
export const POST = route(async (req) => {
  await requireRole('admin');
  const { data: r, file } = await readForm<Record<string, unknown>>(req);
  const fullName = str(r.fullName);
  const period = str(r.committeePeriod);
  const designation = str(r.designation);
  if (!fullName || !period || !designation) throw bad('Committee Period, Full Name, and Designation are required.');

  const record = {
    committee_period: period,
    full_name: fullName,
    designation,
    photo_url: file ? await uploadFile(file, 'committees', fullName) : str(r.photoUrl),
    phone: str(r.phone),
    display_order: Number(r.displayOrder) || 1,
    is_current: !!r.isCurrent,
  };
  const id = str(r.id);
  if (id) {
    check(await db().from('committees').update(record).eq('id', id));
    return { success: true, message: 'Committee member updated.' };
  }
  check(await db().from('committees').insert(record));
  return { success: true, message: 'Committee member added.' };
});
