import { route, readJson, bad, str } from '@/lib/http';
import { db, check } from '@/lib/supabase';
import { requireRole } from '@/lib/auth';

/** Bulk-add names to the Alumni Directory for one Batch Mode + Academic Year (one name per line). */
export const POST = route(async (req) => {
  await requireRole('admin');
  const b = await readJson<{ batchMode?: string; academicYear?: string; names?: string }>(req);
  const batchMode = str(b.batchMode).toUpperCase();
  const academicYear = str(b.academicYear);
  if (!batchMode || !academicYear) throw bad('Batch Mode and Academic Year are required.');

  const names = [...new Set(String(b.names || '').split(/\r?\n/).map((n) => n.trim()).filter(Boolean))];
  if (!names.length) throw bad('Enter at least one name (one per line).');

  const existing = check(
    await db().from('alumni_directory').select('full_name').eq('batch_mode', batchMode).eq('academic_year', academicYear),
  ) as { full_name: string }[];
  const have = new Set((existing || []).map((r) => r.full_name.trim().toLowerCase()));
  const toAdd = names.filter((n) => !have.has(n.toLowerCase()));
  if (toAdd.length) {
    check(
      await db().from('alumni_directory').insert(
        toAdd.map((full_name) => ({ batch_mode: batchMode, academic_year: academicYear, full_name })),
      ),
    );
  }
  const skipped = names.length - toAdd.length;
  return {
    success: true,
    message: `Added ${toAdd.length} name(s)` + (skipped ? `, skipped ${skipped} already listed.` : '.'),
  };
});
