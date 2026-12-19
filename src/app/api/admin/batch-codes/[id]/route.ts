import { route } from '@/lib/http';
import { db, check } from '@/lib/supabase';
import { requireRole } from '@/lib/auth';

export const DELETE = route<{ id: string }>(async (_req, { id }) => {
  await requireRole('admin');
  check(await db().from('batch_codes').delete().eq('id', id));
  return { success: true, message: 'Batch code deleted.' };
});
