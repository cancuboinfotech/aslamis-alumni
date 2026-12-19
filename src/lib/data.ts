import 'server-only';
import { db, check, selectAll } from './supabase';
import { FIELD_COLUMNS, EDITABLE_KEYS, type ProfileKey } from './fields';
import { calculateAge, normalizePhoneDigits, phonesMatch, toDisplayUrl } from './utils';
import type {
  AdminSettings, AlumniEntry, BatchCode, Committee, Glimpse, Member, MemberStatus,
  PublicBootstrap, PublicMember, PublicSettings,
} from './types';

export const DEFAULT_PERIOD = '2026-2027';
const DEFAULT_ORG = 'ASLAMIS Alumni Association';

// ============================================================================ settings

export async function getSettingsMap(): Promise<Record<string, string>> {
  const rows = check(await db().from('settings').select('key,value')) as { key: string; value: string }[];
  const map: Record<string, string> = {};
  for (const r of rows || []) map[r.key] = r.value ?? '';
  return map;
}

export async function setSettings(pairs: Record<string, string>): Promise<void> {
  const rows = Object.entries(pairs).map(([key, value]) => ({ key, value }));
  if (rows.length) check(await db().from('settings').upsert(rows, { onConflict: 'key' }));
}

export function toPublicSettings(s: Record<string, string>): PublicSettings {
  return {
    organizationName: s.OrganizationName || DEFAULT_ORG,
    mission: s.Mission || '',
    vision: s.Vision || '',
    currentCommitteePeriod: s.CurrentCommitteePeriod || DEFAULT_PERIOD,
    membershipEnabled: String(s.MembershipEnabled || 'TRUE').toUpperCase() === 'TRUE',
    logoUrl: s.LogoUrl || '',
    logoDisplayUrl: toDisplayUrl(s.LogoUrl || ''),
  };
}

export function toAdminSettings(s: Record<string, string>): AdminSettings {
  return { ...toPublicSettings(s), adminUsername: s.AdminUsername || 'admin' };
}

/** Safe for the layout: never throws, falls back to defaults if the DB is unreachable. */
export async function getPublicSettingsSafe(): Promise<PublicSettings> {
  try {
    return toPublicSettings(await getSettingsMap());
  } catch (e) {
    console.error('Settings load failed:', e);
    return toPublicSettings({});
  }
}

// ============================================================================ members

export interface MemberRow {
  id: string;
  created_at: string;
  approval_status: MemberStatus;
  membership_id: string | null;
  batch_mode: string;
  academic_year: string;
  batch_code: string;
  full_name: string;
  dob: string | null;
  age: number | null;
  address: string;
  phone: string;
  phone_digits: string;
  secular_qualification: string;
  secular_details: string;
  religious_qualification: string;
  religious_institution: string;
  profession_sector: string;
  job_title: string;
  workplace_location: string;
  marital_status: string;
  family_details: string;
  org_role: string;
  org_role_details: string;
  previous_responsibilities: string;
  photo_url: string;
  committee_period: string;
  application_type: string;
  password_hash: string | null;
  edit_request_status: string;
  pending_edit: Record<string, string> | null;
  updated_at: string;
}

export function rowToMember(r: MemberRow, includeSensitive = false): Member {
  const profile = {} as Record<ProfileKey, string>;
  (Object.keys(FIELD_COLUMNS) as ProfileKey[]).forEach((k) => {
    const v = (r as unknown as Record<string, unknown>)[FIELD_COLUMNS[k]];
    profile[k] = v == null ? '' : String(v).trim();
  });
  const m: Member = {
    ...profile,
    id: r.id,
    timestamp: r.created_at,
    membershipStatus: r.approval_status || 'Pending',
    membershipId: r.membership_id || '',
    age: r.dob ? calculateAge(r.dob) : r.age != null ? String(r.age) : '',
    photoDisplayUrl: toDisplayUrl(r.photo_url),
    committeePeriod: r.committee_period || '',
    applicationType: r.application_type || 'New',
    editRequestStatus: r.edit_request_status || 'None',
    lastUpdated: r.updated_at,
  };
  if (includeSensitive) m.pendingEdit = r.pending_edit || null;
  return m;
}

function rowToPublicMember(r: MemberRow): PublicMember {
  return {
    membershipId: r.membership_id || '',
    batchMode: r.batch_mode,
    academicYear: r.academic_year,
    batchCode: r.batch_code,
    fullName: r.full_name,
    professionSector: r.profession_sector,
    jobTitle: r.job_title,
    workplaceLocation: r.workplace_location,
    orgRole: r.org_role,
    photoDisplayUrl: toDisplayUrl(r.photo_url),
    committeePeriod: r.committee_period,
  };
}

/** Converts a camelCase profile payload into member columns (only keys present). */
export function profileToColumns(
  payload: Partial<Record<ProfileKey, unknown>>,
  keys: readonly ProfileKey[] = EDITABLE_KEYS,
): Record<string, string | null> {
  const out: Record<string, string | null> = {};
  for (const k of keys) {
    if (payload[k] === undefined) continue;
    let v = payload[k] == null ? '' : String(payload[k]).trim();
    if (k === 'batchMode') v = v.toUpperCase();
    out[FIELD_COLUMNS[k]] = k === 'dob' ? (/^\d{4}-\d{2}-\d{2}$/.test(v) ? v : null) : v;
  }
  return out;
}

export async function getMemberRow(id: string): Promise<MemberRow | null> {
  const { data, error } = await db().from('members').select('*').eq('id', id).maybeSingle();
  if (error) throw new Error(error.message);
  return (data as MemberRow) || null;
}

function escapeLike(s: string) {
  return s.replace(/[\\%_]/g, (c) => '\\' + c);
}

/** Finds a member by Membership ID (case-insensitive) or phone number. */
export async function findMemberByIdentifier(identifier: string): Promise<MemberRow | null> {
  const target = String(identifier || '').trim();
  if (!target) return null;

  const byId = check(
    await db().from('members').select('*').ilike('membership_id', escapeLike(target)).limit(1),
  ) as MemberRow[];
  if (byId?.length) return byId[0];

  const digits = normalizePhoneDigits(target);
  if (digits.length < 7) return null;
  return (await findMembersByPhone(digits))[0] || null;
}

/** Members whose phone equals `digits`, or shares its last 10 digits. Oldest first. */
export async function findMembersByPhone(digits: string): Promise<MemberRow[]> {
  const tail = digits.length >= 10 ? digits.slice(-10) : digits;
  const rows = check(
    await db()
      .from('members')
      .select('*')
      .like('phone_digits', `%${tail}`)
      .order('created_at', { ascending: true }),
  ) as MemberRow[];
  return (rows || []).filter((r) => phonesMatch(r.phone_digits, digits));
}

export async function getAllMemberRows(): Promise<MemberRow[]> {
  return selectAll<MemberRow>('members', '*');
}

// ============================================================================ batch codes & directory

interface BatchRow { id: string; batch_mode: string; academic_year: string; batch_code: string; prefix: string }
interface AlumniRow { id: string; batch_mode: string; academic_year: string; full_name: string; admission_number: string }

export async function readBatchCodes(): Promise<BatchCode[]> {
  const rows = await selectAll<BatchRow>('batch_codes', 'id,batch_mode,academic_year,batch_code,prefix');
  return rows.map((r) => ({
    id: r.id,
    batchMode: String(r.batch_mode || '').trim().toUpperCase(),
    academicYear: String(r.academic_year || '').trim(),
    batchCode: String(r.batch_code || '').trim(),
    prefix: String(r.prefix || '').trim() || String(r.batch_code || '').trim(),
  }));
}

export function lookupBatchCode(
  list: BatchCode[], batchMode: string, academicYear: string, batchCode?: string,
): BatchCode | null {
  const mode = String(batchMode || '').trim().toUpperCase();
  const year = String(academicYear || '').trim();
  const code = String(batchCode || '').trim().toUpperCase();
  return (
    (mode && year && list.find((b) => b.batchMode === mode && b.academicYear === year)) ||
    (code && list.find((b) => b.batchCode.toUpperCase() === code)) ||
    (year && list.find((b) => b.academicYear === year)) ||
    null
  );
}

export async function readAlumniDirectory(includeAdmission = false): Promise<AlumniEntry[]> {
  const rows = await selectAll<AlumniRow>('alumni_directory', 'id,batch_mode,academic_year,full_name,admission_number');
  return rows
    .filter((r) => String(r.full_name || '').trim())
    .map((r) => ({
      id: r.id,
      batchMode: String(r.batch_mode || '').trim().toUpperCase(),
      academicYear: String(r.academic_year || '').trim(),
      fullName: String(r.full_name).trim(),
      ...(includeAdmission ? { admissionNumber: r.admission_number || '' } : {}),
    }));
}

// ============================================================================ committees & glimpses

interface CommitteeRow {
  id: string; committee_period: string; full_name: string; designation: string;
  photo_url: string; phone: string; display_order: number; is_current: boolean;
}
interface GlimpseRow {
  id: string; committee_period: string; event_title: string; event_date: string | null;
  description: string; image_urls: string[] | null; created_at: string;
}

export async function readCommittees(): Promise<Committee[]> {
  const rows = await selectAll<CommitteeRow>('committees', '*');
  return rows
    .map((r) => ({
      id: r.id,
      committeePeriod: r.committee_period,
      fullName: r.full_name,
      designation: r.designation,
      photoUrl: r.photo_url,
      photoDisplayUrl: toDisplayUrl(r.photo_url),
      phone: r.phone,
      displayOrder: Number(r.display_order) || 999,
      isCurrent: !!r.is_current,
    }))
    .sort((a, b) => a.displayOrder - b.displayOrder || a.fullName.localeCompare(b.fullName));
}

export async function readGlimpses(): Promise<Glimpse[]> {
  const rows = await selectAll<GlimpseRow>('glimpses', '*');
  return rows
    .map((r) => {
      const urls = (r.image_urls || []).filter(Boolean);
      return {
        id: r.id,
        committeePeriod: r.committee_period,
        eventTitle: r.event_title,
        eventDate: r.event_date || '',
        description: r.description,
        imageUrls: urls,
        imageDisplayUrls: urls.map(toDisplayUrl),
        createdAt: r.created_at,
      };
    })
    .sort((a, b) => (b.eventDate || b.createdAt).localeCompare(a.eventDate || a.createdAt));
}

// ============================================================================ public bootstrap

export async function getPublicBootstrap(): Promise<PublicBootstrap> {
  const [settingsMap, committees, glimpses, approved] = await Promise.all([
    getSettingsMap(),
    readCommittees(),
    readGlimpses(),
    selectAll<MemberRow>('members', '*', (q) => q.eq('approval_status', 'Approved')),
  ]);
  const settings = toPublicSettings(settingsMap);
  const current = settings.currentCommitteePeriod;

  const members = approved
    .filter((r) => r.full_name && (!r.committee_period || r.committee_period === current))
    .map(rowToPublicMember)
    .sort((a, b) =>
      a.membershipId && b.membershipId
        ? a.membershipId.localeCompare(b.membershipId)
        : a.fullName.localeCompare(b.fullName),
    );

  const committeePeriods = [...new Set(committees.map((c) => c.committeePeriod).filter(Boolean))].sort().reverse();
  let defaultCommitteePeriod = current;
  const marked = committees.find((c) => c.isCurrent);
  if (marked?.committeePeriod) defaultCommitteePeriod = marked.committeePeriod;
  else if (committeePeriods.length && !committeePeriods.includes(current)) defaultCommitteePeriod = committeePeriods[0];

  const glimpsePeriods = [...new Set(glimpses.map((g) => g.committeePeriod).filter(Boolean))].sort().reverse();

  return { settings, members, committees, committeePeriods, defaultCommitteePeriod, glimpses, glimpsePeriods };
}
