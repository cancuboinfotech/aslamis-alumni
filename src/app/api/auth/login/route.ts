import { route, readJson, bad, str, HttpError } from '@/lib/http';
import { db, check } from '@/lib/supabase';
import { createSession, hashPassword, verifyPassword } from '@/lib/auth';
import { findMemberByIdentifier, getSettingsMap, rowToMember, setSettings, toPublicSettings } from '@/lib/data';

/** Unified login for members and admin (loginUser). */
export const POST = route(async (req) => {
  const body = await readJson<{ role?: string; identifier?: string; password?: string }>(req);
  const role = str(body.role).toLowerCase() === 'admin' ? 'admin' : 'member';
  const identifier = str(body.identifier);
  const password = str(body.password);
  if (!identifier || !password) throw bad('Please enter both ID/Username and Password.');

  const settingsMap = await getSettingsMap();

  if (role === 'admin') {
    const adminUser = (settingsMap.AdminUsername || 'admin').trim();
    const { ok, upgrade } = await verifyPassword(password, settingsMap.AdminPasswordHash);
    if (identifier.toLowerCase() !== adminUser.toLowerCase() || !ok) {
      throw new HttpError(401, 'Invalid Admin username or password.');
    }
    if (upgrade) await setSettings({ AdminPasswordHash: await hashPassword(password) });
    await createSession({ role: 'admin', sub: adminUser });
    return { success: true, role: 'admin', username: adminUser };
  }

  const row = await findMemberByIdentifier(identifier);
  if (!row) throw new HttpError(404, 'No member account found with that Membership ID or Phone Number.');
  if (!row.password_hash) throw bad('Portal password is not configured for this record yet.');
  const { ok, upgrade } = await verifyPassword(password, row.password_hash);
  if (!ok) throw new HttpError(401, 'Incorrect Password / PIN.');
  if (upgrade) {
    check(await db().from('members').update({ password_hash: await hashPassword(password) }).eq('id', row.id));
  }

  await createSession({ role: 'member', sub: row.id });
  return { success: true, role: 'member', member: rowToMember(row, true), settings: toPublicSettings(settingsMap) };
});
