#!/usr/bin/env node
/**
 * One-time import of the existing Google Sheet into Supabase.
 *
 * 1. In Google Sheets, export each tab with File -> Download -> CSV and save them in
 *    one folder with these names (any missing file is skipped):
 *      Sheet1.csv  BATCH_CODE.csv  Alumni_Directory.csv  Committees.csv  Glimpses.csv  Settings.csv
 * 2. Run:   node --env-file=.env.local scripts/import-from-sheets.mjs ./data
 *
 * Existing SHA-256 password hashes are kept: members and the admin can still log in with
 * their old passwords, and are upgraded to bcrypt automatically on their next login.
 * Drive photo links are kept and still display. Run on an EMPTY database: it inserts rows.
 */
import fs from 'node:fs';
import path from 'node:path';
import { parse } from 'csv-parse/sync';
import { createClient } from '@supabase/supabase-js';

const dir = process.argv[2] || './data';
const url = process.env.SUPABASE_URL;
const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
if (!url || !key) {
  console.error('Set SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY (e.g. node --env-file=.env.local ...).');
  process.exit(1);
}
const db = createClient(url, key, { auth: { persistSession: false } });

function readCsv(name) {
  const file = path.join(dir, name);
  if (!fs.existsSync(file)) {
    console.log(`- ${name}: not found, skipped`);
    return null;
  }
  const rows = parse(fs.readFileSync(file), { bom: true, relax_column_count: true, skip_empty_lines: true });
  return { headers: rows[0] || [], rows: rows.slice(1) };
}

const s = (v) => (v == null ? '' : String(v).trim());

/** Flexible header lookup, same rules as the Apps Script findColIndex_. */
function col(headers, candidates) {
  const lower = headers.map((h) => s(h).toLowerCase());
  for (const c of candidates) {
    const i = lower.indexOf(c);
    if (i >= 0) return i;
  }
  for (const c of candidates) {
    const i = lower.findIndex((h) => h.includes(c));
    if (i >= 0) return i;
  }
  return -1;
}

function toTimestamp(v) {
  const x = s(v);
  const m = x.match(/^(\d{4}-\d{2}-\d{2})[ T](\d{2}:\d{2}(:\d{2})?)$/);
  if (m) return `${m[1]}T${m[2].length === 5 ? m[2] + ':00' : m[2]}+05:30`;
  const d = new Date(x);
  return isNaN(d.getTime()) ? new Date().toISOString() : d.toISOString();
}

function toDate(v) {
  const x = s(v);
  if (/^\d{4}-\d{2}-\d{2}$/.test(x)) return x;
  const m = x.match(/^(\d{1,2})[/.-](\d{1,2})[/.-](\d{4})$/); // dd/mm/yyyy
  if (m) return `${m[3]}-${m[2].padStart(2, '0')}-${m[1].padStart(2, '0')}`;
  return null;
}

async function insertAll(table, records) {
  for (let i = 0; i < records.length; i += 200) {
    const { error } = await db.from(table).insert(records.slice(i, i + 200));
    if (error) throw new Error(`${table}: ${error.message}`);
  }
  console.log(`✓ ${table}: ${records.length} row(s)`);
}

const STATUSES = ['Pending', 'Approved', 'Rejected', 'Expired'];

async function main() {
  // Batch codes and directory first: the members trigger reads them on approval.
  const batch = readCsv('BATCH_CODE.csv');
  if (batch) {
    const h = batch.headers;
    const [mi, yi, ci, pi] = [col(h, ['batch mode', 'mode']), col(h, ['academic year', 'year']), col(h, ['batch code', 'code']), col(h, ['prefix', 'id prefix', 'membership prefix'])];
    const seen = new Set();
    const recs = [];
    for (const r of batch.rows) {
      const rec = { batch_mode: s(r[mi]).toUpperCase(), academic_year: s(r[yi]), batch_code: ci >= 0 ? s(r[ci]) : '', prefix: pi >= 0 ? s(r[pi]) : '' };
      const k = rec.batch_mode + '|' + rec.academic_year;
      if (!rec.batch_mode || !rec.academic_year || seen.has(k)) continue;
      seen.add(k);
      recs.push(rec);
    }
    await insertAll('batch_codes', recs);
  }

  const alumni = readCsv('Alumni_Directory.csv');
  if (alumni) {
    const h = alumni.headers;
    const [mi, yi, ni, ai] = [col(h, ['batch mode', 'mode']), col(h, ['academic year', 'year']), col(h, ['full name', 'name', 'student name']), col(h, ['admission number', 'admission no', 'membership id'])];
    await insertAll(
      'alumni_directory',
      alumni.rows
        .filter((r) => s(r[ni]))
        .map((r) => ({ batch_mode: s(r[mi]).toUpperCase(), academic_year: s(r[yi]), full_name: s(r[ni]), admission_number: ai >= 0 ? s(r[ai]) : '' })),
    );
  }

  // Sheet1: fixed column positions A..AD
  const members = readCsv('Sheet1.csv');
  if (members) {
    const recs = members.rows
      .filter((r) => s(r[6]))
      .map((r) => {
        const status = STATUSES.includes(s(r[1])) ? s(r[1]) : 'Pending';
        let pending = null;
        try { pending = s(r[28]) ? JSON.parse(r[28]) : null; } catch { pending = null; }
        const editStatus = ['None', 'Pending', 'Rejected'].includes(s(r[27])) ? s(r[27]) : 'None';
        return {
          created_at: toTimestamp(r[0]),
          approval_status: status,
          membership_id: s(r[2]) || null,
          batch_mode: s(r[3]).toUpperCase(),
          academic_year: s(r[4]),
          batch_code: s(r[5]),
          full_name: s(r[6]),
          dob: toDate(r[7]),
          age: /^\d+$/.test(s(r[8])) ? Number(s(r[8])) : null,
          address: s(r[9]),
          phone: s(r[10]).replace(/^'+/, ''),
          secular_qualification: s(r[11]),
          secular_details: s(r[12]),
          religious_qualification: s(r[13]),
          religious_institution: s(r[14]),
          profession_sector: s(r[15]),
          job_title: s(r[16]),
          workplace_location: s(r[17]),
          marital_status: s(r[18]),
          family_details: s(r[19]),
          org_role: s(r[20]),
          org_role_details: s(r[21]),
          previous_responsibilities: s(r[22]),
          photo_url: s(r[23]),
          committee_period: s(r[24]),
          application_type: s(r[25]) === 'Renewal' ? 'Renewal' : 'New',
          password_hash: s(r[26]) || null,
          edit_request_status: pending ? editStatus : editStatus === 'Pending' ? 'None' : editStatus,
          pending_edit: pending,
        };
      })
      // Rows with an existing ID first, so newly generated IDs continue after them.
      .sort((a, b) => Number(!a.membership_id) - Number(!b.membership_id) || a.created_at.localeCompare(b.created_at));
    // Insert one at a time so the approval trigger sees earlier rows when numbering.
    for (const rec of recs) {
      const { error } = await db.from('members').insert(rec);
      if (error) console.error(`  ! ${rec.full_name}: ${error.message}`);
    }
    console.log(`✓ members: ${recs.length} row(s) processed`);
  }

  const committees = readCsv('Committees.csv');
  if (committees) {
    await insertAll(
      'committees',
      committees.rows
        .filter((r) => s(r[2]) && s(r[1]) && s(r[3]))
        .map((r) => ({
          committee_period: s(r[1]),
          full_name: s(r[2]),
          designation: s(r[3]),
          photo_url: s(r[4]),
          phone: s(r[5]).replace(/^'+/, ''),
          display_order: Number(s(r[6])) || 999,
          is_current: s(r[7]).toUpperCase() === 'TRUE',
        })),
    );
  }

  const glimpses = readCsv('Glimpses.csv');
  if (glimpses) {
    await insertAll(
      'glimpses',
      glimpses.rows
        .filter((r) => s(r[2]) && s(r[1]))
        .map((r) => {
          let urls = [];
          try { urls = JSON.parse(s(r[5]) || '[]'); } catch { urls = []; }
          return {
            committee_period: s(r[1]),
            event_title: s(r[2]),
            event_date: toDate(r[3]),
            description: s(r[4]),
            image_urls: Array.isArray(urls) ? urls.filter(Boolean).map(String) : [],
            created_at: toTimestamp(r[6]),
          };
        }),
    );
  }

  const settings = readCsv('Settings.csv');
  if (settings) {
    const recs = settings.rows.filter((r) => s(r[0])).map((r) => ({ key: s(r[0]), value: s(r[1]) }));
    const { error } = await db.from('settings').upsert(recs, { onConflict: 'key' });
    if (error) throw new Error('settings: ' + error.message);
    console.log(`✓ settings: ${recs.length} key(s) (admin password carried over from the sheet)`);
  }

  console.log('Import finished.');
}

main().catch((e) => {
  console.error(e.message || e);
  process.exit(1);
});
