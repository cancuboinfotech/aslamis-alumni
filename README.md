# ASLAMIS Alumni Association — Next.js + Supabase

A port of the Google Apps Script portal (`Code.gs` + `Index.html`) to **Next.js 16 (App Router)** and **Supabase**
(Postgres + Storage). All features are kept: public home/directory, committee, glimpses gallery, bilingual
membership form with cascading Batch Mode → Academic Year → Name dropdowns, renewal, digital membership card
(PNG/print), member portal with admin-approved edit requests, and the full admin console.

## Setup

1. **Create a Supabase project** at supabase.com.
2. **Run the schema:** open *SQL Editor*, paste `supabase/migrations/0001_init.sql`, and run it. Or use the CLI:
   `supabase db push`. This creates the tables, the approval trigger, the settings, and the `uploads` storage bucket.
3. **Configure the environment:** copy `.env.example` to `.env.local` and fill in:
   - `SUPABASE_URL` and `SUPABASE_SERVICE_ROLE_KEY` (Project Settings → API). The service-role key is
     **server-only**. Never prefix it with `NEXT_PUBLIC_`.
   - `SESSION_SECRET`: a random string of at least 32 characters (`openssl rand -base64 48`).
4. **Run it:**
   ```bash
   npm install
   npm run dev        # http://localhost:3000
   ```
5. **Log in as admin** at `/login` → Admin, with `admin` / `Aslamis@2026`, then **change the password right away**
   under Settings.
6. Under **Admin → Batches & Directory**, add your Batch Codes (with ID prefixes) and paste the alumni names. These
   were the `BATCH_CODE` and `Alumni_Directory` tabs.

Deploy to Vercel (or any Node host) with the same three environment variables.

## Moving your existing Google Sheet data

In Google Sheets, download each tab as CSV (*File → Download → CSV*) into a `data/` folder, named
`Sheet1.csv`, `BATCH_CODE.csv`, `Alumni_Directory.csv`, `Committees.csv`, `Glimpses.csv`, and `Settings.csv`. Then run
this against the **empty** database:

```bash
node --env-file=.env.local scripts/import-from-sheets.mjs ./data
```

Existing passwords keep working: the old SHA-256 hashes are accepted, and each one is upgraded to bcrypt on that
person's next login. Drive photo links still display. If you import `Settings.csv`, the admin password from the sheet
carries over too.

## How the Apps Script pieces map

| Apps Script | Here |
|---|---|
| Sheet1 / BATCH_CODE / Alumni_Directory / Settings / Committees / Glimpses tabs | `members`, `batch_codes`, `alumni_directory`, `settings`, `committees`, `glimpses` tables |
| Drive folder "ASLAMIS Alumni Uploads" | Supabase Storage bucket `uploads` (public read) |
| `onEdit` + `assignMembershipIdAndSyncDirectory_` | Postgres trigger `members_before_write`. It fires both for the admin console **and** when you set `approval_status = 'Approved'` by hand in the Supabase Table Editor. |
| Column B dropdown (Pending/Approved/Rejected) | `check` constraint (adds `Expired`) |
| `CacheService` session tokens | Signed, httpOnly JWT cookie (6h, sliding) |
| `google.script.run.*` functions | Route handlers under `src/app/api/**` |

**Membership ID rule (unchanged):** the prefix comes from the batch code's `prefix`, then its `batch_code`, then
`ASLAMIS-<MODE>-`, and the number is the highest existing number for that prefix plus 1, zero-padded to 2 digits
(`01`, `02`, …). A per-prefix advisory lock means simultaneous approvals never get the same ID, and a unique index
blocks duplicates.

## Security notes

- Every table has Row Level Security enabled with **no** public policies. The browser never talks to Supabase directly;
  all reads and writes go through the Next.js server with the service-role key, and the server checks the session role.
- Passwords are bcrypt-hashed. The private directory hides phone numbers and addresses, as before.
- Uploaded photos and documents are publicly readable by URL, the same as the old "anyone with the link" Drive
  sharing. Uploads are limited to images and PDFs of 4.5 MB or less.

## Project layout

```
supabase/migrations/0001_init.sql   schema, trigger, RLS, defaults, storage bucket
scripts/import-from-sheets.mjs      one-time CSV import
src/lib/                            supabase client, auth, data access, storage, types
src/app/                            pages (/, /committee, /membership, /glimpses, /login) + api routes
src/components/                     UI (MembershipClient, Portal, MemberDashboard, admin/*)
```
