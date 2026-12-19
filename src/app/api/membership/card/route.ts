import { route, readJson, bad, str, HttpError } from '@/lib/http';
import { db, check } from '@/lib/supabase';
import { getSettingsMap, toPublicSettings, type MemberRow } from '@/lib/data';
import { normalizePhoneDigits, phonesMatch, toDisplayUrl } from '@/lib/utils';
import type { CardData } from '@/lib/types';

/** Digital membership card lookup by ID + phone (lookupMembershipCard). */
export const POST = route(async (req): Promise<CardData> => {
  const body = await readJson<{ membershipId?: string; phone?: string }>(req);
  const id = str(body.membershipId);
  const phone = str(body.phone);
  if (!id || normalizePhoneDigits(phone).length < 7) {
    throw bad('Please enter both your Membership ID and registered Phone Number.');
  }
  const rows = check(
    await db().from('members').select('*').ilike('membership_id', id.replace(/[\\%_]/g, (c) => '\\' + c)),
  ) as MemberRow[];
  const r = (rows || []).find((x) => phonesMatch(x.phone, phone));
  if (!r) throw new HttpError(404, 'No matching approved membership found for the provided ID and phone number.');
  if (r.approval_status !== 'Approved') {
    throw bad(`Membership status is currently "${r.approval_status}". Card is available once Approved.`);
  }
  const s = toPublicSettings(await getSettingsMap());
  return {
    organizationName: s.organizationName,
    logoDisplayUrl: s.logoDisplayUrl,
    fullName: r.full_name,
    membershipId: r.membership_id || '',
    batchCode: r.batch_code,
    academicYear: r.academic_year,
    batchMode: r.batch_mode,
    committeePeriod: r.committee_period,
    jobTitle: r.job_title,
    workplaceLocation: r.workplace_location,
    orgRole: r.org_role,
    photoDisplayUrl: toDisplayUrl(r.photo_url),
  };
});
