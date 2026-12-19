import 'server-only';
import { createHash, timingSafeEqual } from 'crypto';
import bcrypt from 'bcryptjs';
import { SignJWT, jwtVerify } from 'jose';
import { cookies } from 'next/headers';
import { HttpError } from './http';

const COOKIE = 'aslamis_session';
const TTL_SECONDS = 6 * 60 * 60; // 6 hours, sliding (same as the Apps Script cache TTL)

export type Role = 'admin' | 'member';
export interface Session {
  role: Role;
  /** admin username, or member UUID */
  sub: string;
}

function secret(): Uint8Array {
  const s = process.env.SESSION_SECRET;
  if (!s || s.length < 32) throw new Error('SESSION_SECRET must be set (at least 32 characters).');
  return new TextEncoder().encode(s);
}

export async function createSession(session: Session): Promise<void> {
  const token = await new SignJWT({ role: session.role })
    .setProtectedHeader({ alg: 'HS256' })
    .setSubject(session.sub)
    .setIssuedAt()
    .setExpirationTime(`${TTL_SECONDS}s`)
    .sign(secret());
  (await cookies()).set(COOKIE, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    path: '/',
    maxAge: TTL_SECONDS,
  });
}

export async function getSession(): Promise<Session | null> {
  const token = (await cookies()).get(COOKIE)?.value;
  if (!token) return null;
  try {
    const { payload } = await jwtVerify(token, secret(), { algorithms: ['HS256'] });
    if ((payload.role === 'admin' || payload.role === 'member') && payload.sub) {
      return { role: payload.role, sub: payload.sub };
    }
  } catch {
    /* expired or tampered */
  }
  return null;
}

export async function clearSession(): Promise<void> {
  (await cookies()).delete(COOKIE);
}

/** Validates the session role and slides its expiry forward. */
export async function requireRole(role: Role): Promise<Session> {
  const session = await getSession();
  if (!session) throw new HttpError(401, 'Session expired. Please log in again.');
  if (session.role !== role) throw new HttpError(403, 'Access denied: Insufficient permissions.');
  await createSession(session);
  return session;
}

// ---------------------------------------------------------------- passwords

export function hashPassword(plain: string): Promise<string> {
  return bcrypt.hash(plain, 10);
}

const LEGACY_SHA256 = /^[a-f0-9]{64}$/i;

/**
 * Verifies bcrypt hashes, and legacy SHA-256 hex hashes imported from the
 * Google Sheet (so existing members can still log in). `upgrade` tells the
 * caller to re-hash with bcrypt.
 */
export async function verifyPassword(
  plain: string,
  stored: string | null | undefined,
): Promise<{ ok: boolean; upgrade: boolean }> {
  if (!plain || !stored) return { ok: false, upgrade: false };
  if (LEGACY_SHA256.test(stored)) {
    const digest = createHash('sha256').update(plain, 'utf8').digest();
    const expected = Buffer.from(stored.toLowerCase(), 'hex');
    const ok = digest.length === expected.length && timingSafeEqual(digest, expected);
    return { ok, upgrade: ok };
  }
  try {
    return { ok: await bcrypt.compare(plain, stored), upgrade: false };
  } catch {
    return { ok: false, upgrade: false };
  }
}
