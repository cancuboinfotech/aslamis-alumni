import { route, readForm, bad, str } from '@/lib/http';
import { db, check } from '@/lib/supabase';
import { hashPassword } from '@/lib/auth';
import { uploadFile } from '@/lib/storage';
import {
  findMembersByPhone, getSettingsMap, lookupBatchCode, profileToColumns, readBatchCodes, toPublicSettings,
} from '@/lib/data';
import { normalizePhoneDigits } from '@/lib/utils';

/** New member application (submitNewApplication). */
export const POST = route(async (req) => {
  const { data: p, file } = await readForm<Record<string, unknown>>(req);
  const settings = toPublicSettings(await getSettingsMap());
  if (!settings.membershipEnabled) {
    throw bad('Membership registration for the current period is currently closed.');
  }

  const batchMode = str(p.batchMode).toUpperCase();
  const academicYear = str(p.academicYear);
  const fullName = str(p.fullName);
  const phone = str(p.phone);
  const password = str(p.password);

  if (!batchMode) throw bad('Please select Batch Mode (OFFLINE / ONLINE).');
  if (!academicYear) throw bad('Please select Academic Year.');
  if (!fullName) throw bad('Full Name is required.');
  if (!phone) throw bad('Phone Number is required.');
  const digits = normalizePhoneDigits(phone);
  if (digits.length < 7) throw bad('Please enter a valid Phone Number.');
  if (password.length < 4) throw bad('Please set a login Password/PIN (minimum 4 characters).');

  const period = settings.currentCommitteePeriod;
  const dup = (await findMembersByPhone(digits)).find(
    (r) => r.committee_period === period && (r.approval_status === 'Pending' || r.approval_status === 'Approved'),
  );
  if (dup) {
    throw bad(`An application with this phone number already exists for ${period} (Status: ${dup.approval_status}).`);
  }

  const batch = lookupBatchCode(await readBatchCodes(), batchMode, academicYear, str(p.batchCode));
  const photoUrl = file ? await uploadFile(file, 'members', fullName) : '';

  check(
    await db().from('members').insert({
      ...profileToColumns(p),
      batch_mode: batchMode,
      academic_year: academicYear,
      batch_code: batch?.batchCode || str(p.batchCode),
      full_name: fullName,
      phone,
      photo_url: photoUrl,
      committee_period: period,
      application_type: 'New',
      approval_status: 'Pending',
      edit_request_status: 'None',
      password_hash: await hashPassword(password),
    }),
  );

  return {
    success: true,
    message: 'നിങ്ങളുടെ വിവരങ്ങൾ വിജയകരമായി സമർപ്പിച്ചു! (Your details have been submitted successfully!)',
  };
});
