import { route } from '@/lib/http';
import { db, check } from '@/lib/supabase';
import { requireRole } from '@/lib/auth';

export const DELETE = route<{ id: string }>(async (_req, { id }) => {
  await requireRole('admin');
  check(await db().from('alumni_directory').delete().eq('id', id));
  return { success: true, message: 'Name removed from directory.' };
});
