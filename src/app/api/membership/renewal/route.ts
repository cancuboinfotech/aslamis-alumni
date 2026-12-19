import { route, readForm, bad, str, HttpError } from '@/lib/http';
import { db, check } from '@/lib/supabase';
import { hashPassword, verifyPassword } from '@/lib/auth';
import { uploadFile } from '@/lib/storage';
import {
  findMemberByIdentifier, getSettingsMap, lookupBatchCode, profileToColumns, readBatchCodes, toPublicSettings,
} from '@/lib/data';

/** Submits a renewal (submitRenewalApplication): keeps the Membership ID, resets status to Pending. */
export const POST = route(async (req) => {
  const { data: p, file } = await readForm<Record<string, unknown>>(req);
  const settings = toPublicSettings(await getSettingsMap());
  if (!settings.membershipEnabled) throw bad('Membership renewal for the current period is currently closed.');

  const row = await findMemberByIdentifier(str(p.identifier));
  if (!row) throw new HttpError(404, 'Member record not found.');
  const { ok } = await verifyPassword(str(p.password), row.password_hash);
  if (!ok) throw new HttpError(401, 'Verification failed. Please verify your Password/PIN.');

  const batchMode = (str(p.batchMode) || row.batch_mode).toUpperCase();
  const academicYear = str(p.academicYear) || row.academic_year;
  const batch = lookupBatchCode(await readBatchCodes(), batchMode, academicYear, str(p.batchCode) || row.batch_code);
  const fullName = str(p.fullName) || row.full_name;
  const newPassword = str(p.newPassword);
  const photoUrl = file ? await uploadFile(file, 'members', fullName) : row.photo_url;

  check(
    await db()
      .from('members')
      .update({
        ...profileToColumns(p),
        batch_mode: batchMode,
        academic_year: academicYear,
        batch_code: batch?.batchCode || str(p.batchCode) || row.batch_code,
        full_name: fullName,
        phone: str(p.phone) || row.phone,
        photo_url: photoUrl,
        committee_period: settings.currentCommitteePeriod,
        application_type: 'Renewal',
        approval_status: 'Pending',
        edit_request_status: 'None',
        pending_edit: null,
        password_hash: newPassword.length >= 4 ? await hashPassword(newPassword) : row.password_hash,
      })
      .eq('id', row.id),
  );

  return {
    success: true,
    message:
      'നിങ്ങളുടെ അംഗത്വ പുതുക്കൽ അപേക്ഷ വിജയകരമായി സമർപ്പിച്ചു! (Your renewal application has been submitted successfully!)',
  };
});
