import { route, readJson, bad, str, HttpError } from '@/lib/http';
import { verifyPassword } from '@/lib/auth';
import { findMemberByIdentifier, getSettingsMap, rowToMember, toPublicSettings } from '@/lib/data';

/** Loads a member's profile for renewal (fetchMemberForRenewal). */
export const POST = route(async (req) => {
  const body = await readJson<{ identifier?: string; password?: string }>(req);
  const settings = toPublicSettings(await getSettingsMap());
  if (!settings.membershipEnabled) throw bad('Membership renewal for the current period is currently closed.');

  const row = await findMemberByIdentifier(str(body.identifier));
  if (!row) throw new HttpError(404, 'No member found with that Membership ID or Phone Number.');
  if (!row.password_hash) throw bad('No portal password is set for this legacy record. Please contact Admin.');
  const { ok } = await verifyPassword(str(body.password), row.password_hash);
  if (!ok) throw new HttpError(401, 'Incorrect Password / PIN.');

  return { success: true, member: rowToMember(row), currentCommitteePeriod: settings.currentCommitteePeriod };
});
