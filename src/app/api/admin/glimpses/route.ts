import { route, readForm, bad, str } from '@/lib/http';
import { db, check } from '@/lib/supabase';
import { requireRole } from '@/lib/auth';
import { uploadFile } from '@/lib/storage';

/** Create or update a Glimpses event with photos (saveGlimpseEvent). */
export const POST = route(async (req) => {
  await requireRole('admin');
  const { data: e, files } = await readForm<Record<string, unknown>>(req);
  const title = str(e.eventTitle);
  const period = str(e.committeePeriod);
  if (!title || !period) throw bad('Event Title and Committee Period are required.');

  const urls = Array.isArray(e.existingImageUrls) ? e.existingImageUrls.map(str).filter(Boolean) : [];
  for (const f of files) urls.push(await uploadFile(f, 'glimpses', title));

  const eventDate = str(e.eventDate);
  const record = {
    committee_period: period,
    event_title: title,
    event_date: /^\d{4}-\d{2}-\d{2}$/.test(eventDate) ? eventDate : null,
    description: str(e.description),
    image_urls: urls,
  };
  const id = str(e.id);
  if (id) {
    check(await db().from('glimpses').update(record).eq('id', id));
    return { success: true, message: 'Glimpse event updated.' };
  }
  check(await db().from('glimpses').insert(record));
  return { success: true, message: 'Glimpse event created.' };
});
