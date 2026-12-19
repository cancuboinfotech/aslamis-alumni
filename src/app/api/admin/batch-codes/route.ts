import { route, readJson, bad, str } from '@/lib/http';
import { db, check } from '@/lib/supabase';
import { requireRole } from '@/lib/auth';

/** Add or update a BATCH_CODE row (Batch Mode + Academic Year are unique). */
export const POST = route(async (req) => {
  await requireRole('admin');
  const b = await readJson<Record<string, unknown>>(req);
  const batchMode = str(b.batchMode).toUpperCase();
  const academicYear = str(b.academicYear);
  if (!batchMode || !academicYear) throw bad('Batch Mode and Academic Year are required.');
  check(
    await db().from('batch_codes').upsert(
      { batch_mode: batchMode, academic_year: academicYear, batch_code: str(b.batchCode), prefix: str(b.prefix) },
      { onConflict: 'batch_mode,academic_year' },
    ),
  );
  return { success: true, message: 'Batch code saved.' };
});
