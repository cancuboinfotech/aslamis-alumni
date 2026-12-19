import { route, readJson, bad, str } from '@/lib/http';
import { db, check } from '@/lib/supabase';
import { requireRole } from '@/lib/auth';
import { setSettings } from '@/lib/data';

/** Mark one committee period as current (setCurrentCommitteePeriod). */
export const POST = route(async (req) => {
  await requireRole('admin');
  const period = str((await readJson<{ period?: string }>(req)).period);
  if (!period) throw bad('Please enter a committee period.');
  check(await db().from('committees').update({ is_current: false }).neq('committee_period', period));
  check(await db().from('committees').update({ is_current: true }).eq('committee_period', period));
  await setSettings({ CurrentCommitteePeriod: period });
  return { success: true, message: `Current committee period set to ${period}.` };
});
