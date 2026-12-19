-- ============================================================================
-- ASLAMIS ALUMNI ASSOCIATION — Supabase schema
-- Replaces the Google Sheets tabs: Sheet1 -> members, BATCH_CODE -> batch_codes,
-- Alumni_Directory -> alumni_directory, Settings -> settings,
-- Committees -> committees, Glimpses -> glimpses. Drive uploads -> Storage "uploads".
-- ============================================================================

create extension if not exists pgcrypto with schema extensions;

-- ---------------------------------------------------------------- settings
create table if not exists public.settings (
  key   text primary key,
  value text not null default ''
);

-- ---------------------------------------------------------------- batch codes
create table if not exists public.batch_codes (
  id            uuid primary key default gen_random_uuid(),
  batch_mode    text not null,              -- OFFLINE / ONLINE
  academic_year text not null,
  batch_code    text not null default '',
  prefix        text not null default '',   -- Membership ID prefix (falls back to batch_code)
  created_at    timestamptz not null default now(),
  unique (batch_mode, academic_year)
);

-- ---------------------------------------------------------------- alumni directory
create table if not exists public.alumni_directory (
  id               uuid primary key default gen_random_uuid(),
  batch_mode       text not null default '',
  academic_year    text not null default '',
  full_name        text not null,
  admission_number text not null default '',
  created_at       timestamptz not null default now()
);
create index if not exists alumni_directory_mode_year_idx
  on public.alumni_directory (batch_mode, academic_year);

-- ---------------------------------------------------------------- members (Sheet1)
create table if not exists public.members (
  id                         uuid primary key default gen_random_uuid(),
  created_at                 timestamptz not null default now(),          -- A Timestamp
  approval_status            text not null default 'Pending'              -- B
    check (approval_status in ('Pending', 'Approved', 'Rejected', 'Expired')),
  membership_id              text,                                        -- C (auto on approval)
  batch_mode                 text not null default '',                    -- D
  academic_year              text not null default '',                    -- E
  batch_code                 text not null default '',                    -- F
  full_name                  text not null,                               -- G
  dob                        date,                                        -- H
  age                        integer,                                     -- I (legacy; computed from dob when present)
  address                    text not null default '',                    -- J
  phone                      text not null default '',                    -- K
  phone_digits               text generated always as (regexp_replace(phone, '\D', '', 'g')) stored,
  secular_qualification      text not null default '',                    -- L
  secular_details            text not null default '',                    -- M
  religious_qualification    text not null default '',                    -- N
  religious_institution      text not null default '',                    -- O
  profession_sector          text not null default '',                    -- P
  job_title                  text not null default '',                    -- Q
  workplace_location         text not null default '',                    -- R
  marital_status             text not null default '',                    -- S
  family_details             text not null default '',                    -- T
  org_role                   text not null default '',                    -- U
  org_role_details           text not null default '',                    -- V
  previous_responsibilities  text not null default '',                    -- W
  photo_url                  text not null default '',                    -- X
  committee_period           text not null default '',                    -- Y
  application_type           text not null default 'New'                  -- Z
    check (application_type in ('New', 'Renewal')),
  password_hash              text,                                        -- AA (bcrypt; legacy SHA-256 accepted & upgraded)
  edit_request_status        text not null default 'None'                 -- AB
    check (edit_request_status in ('None', 'Pending', 'Rejected')),
  pending_edit               jsonb,                                       -- AC
  updated_at                 timestamptz not null default now()           -- AD
);
create unique index if not exists members_membership_id_key
  on public.members (upper(membership_id))
  where membership_id is not null and membership_id <> '';
create index if not exists members_phone_digits_idx on public.members (phone_digits);
create index if not exists members_status_idx on public.members (approval_status);

-- ---------------------------------------------------------------- committees
create table if not exists public.committees (
  id               uuid primary key default gen_random_uuid(),
  committee_period text not null,
  full_name        text not null,
  designation      text not null,
  photo_url        text not null default '',
  phone            text not null default '',
  display_order    integer not null default 1,
  is_current       boolean not null default false,
  created_at       timestamptz not null default now()
);

-- ---------------------------------------------------------------- glimpses
create table if not exists public.glimpses (
  id               uuid primary key default gen_random_uuid(),
  committee_period text not null,
  event_title      text not null,
  event_date       date,
  description      text not null default '',
  image_urls       text[] not null default '{}',
  created_at       timestamptz not null default now()
);

-- ============================================================================
-- APPROVAL TRIGGER (replaces Apps Script onEdit + assignMembershipIdAndSyncDirectory_)
-- Fires for the web Admin console AND for manual edits in the Supabase table
-- editor: whenever a member is Approved without a Membership ID, the next
-- sequential ID (prefix + 01, 02, 03...) is generated from batch_codes, and the
-- Admission Number is written back to alumni_directory.
-- ============================================================================
create or replace function public.members_before_write()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_prefix text;
  v_code   text;
  v_found  boolean := false;
  v_max    numeric;
  v_next   numeric;
begin
  new.updated_at    := now();
  new.batch_mode    := upper(trim(coalesce(new.batch_mode, '')));
  new.membership_id := nullif(trim(coalesce(new.membership_id, '')), '');

  if new.approval_status = 'Approved' then
    -- 1) Exact match on Batch Mode + Academic Year
    if new.batch_mode <> '' and trim(new.academic_year) <> '' then
      select b.prefix, b.batch_code into v_prefix, v_code
      from batch_codes b
      where upper(trim(b.batch_mode)) = new.batch_mode
        and trim(b.academic_year) = trim(new.academic_year)
      limit 1;
      v_found := found;
    end if;
    -- 2) Fallback: Batch Code
    if not v_found and trim(new.batch_code) <> '' then
      select b.prefix, b.batch_code into v_prefix, v_code
      from batch_codes b
      where upper(trim(b.batch_code)) = upper(trim(new.batch_code))
      limit 1;
      v_found := found;
    end if;
    -- 3) Fallback: Academic Year
    if not v_found and trim(new.academic_year) <> '' then
      select b.prefix, b.batch_code into v_prefix, v_code
      from batch_codes b
      where trim(b.academic_year) = trim(new.academic_year)
      limit 1;
      v_found := found;
    end if;

    if trim(new.batch_code) = '' and v_found and coalesce(trim(v_code), '') <> '' then
      new.batch_code := trim(v_code);
    end if;

    if new.membership_id is null then
      v_prefix := coalesce(
        nullif(trim(v_prefix), ''),
        nullif(trim(v_code), ''),
        nullif(trim(new.batch_code), ''),
        case when new.batch_mode <> '' then 'ASLAMIS-' || new.batch_mode || '-' else 'ASLAMIS-' end
      );

      -- Serialise ID generation per prefix so concurrent approvals never collide
      perform pg_advisory_xact_lock(hashtext('aslamis_membership_id:' || upper(v_prefix)));

      select coalesce(max(
               nullif(substring(
                 regexp_replace(substr(m.membership_id, length(v_prefix) + 1), '^[-_/]', '')
                 from '^[0-9]+'), '')::numeric
             ), 0)
        into v_max
      from members m
      where m.id <> new.id
        and m.membership_id is not null
        and left(upper(m.membership_id), length(v_prefix)) = upper(v_prefix);

      v_next := v_max + 1;
      new.membership_id := v_prefix || case when v_next < 10 then '0' else '' end || v_next::text;
    end if;

    -- Sync Admission Number into alumni_directory (first matching name)
    if tg_op = 'INSERT'
       or old.approval_status is distinct from 'Approved'
       or old.membership_id is distinct from new.membership_id then
      update alumni_directory a
         set admission_number = new.membership_id
       where a.id = (
         select a2.id from alumni_directory a2
         where lower(trim(a2.full_name)) = lower(trim(new.full_name))
           and (new.batch_mode = '' or trim(a2.batch_mode) = '' or upper(trim(a2.batch_mode)) = new.batch_mode)
           and (trim(new.academic_year) = '' or trim(a2.academic_year) = '' or trim(a2.academic_year) = trim(new.academic_year))
         order by a2.created_at
         limit 1
       );
    end if;
  end if;

  return new;
end;
$$;

drop trigger if exists members_before_write on public.members;
create trigger members_before_write
  before insert or update on public.members
  for each row execute function public.members_before_write();

-- ============================================================================
-- ROW LEVEL SECURITY
-- All tables are locked down: no anon/authenticated policies. The Next.js server
-- talks to Supabase with the service-role key and enforces its own sessions.
-- ============================================================================
alter table public.settings         enable row level security;
alter table public.batch_codes      enable row level security;
alter table public.alumni_directory enable row level security;
alter table public.members          enable row level security;
alter table public.committees       enable row level security;
alter table public.glimpses         enable row level security;

-- ============================================================================
-- DEFAULT SETTINGS (admin / Aslamis@2026 — CHANGE IT after first login)
-- ============================================================================
insert into public.settings (key, value) values
  ('OrganizationName', 'ASLAMIS Alumni Association'),
  ('Mission', 'To foster lifelong brotherhood, academic excellence, ethical leadership, and community service among ASLAMIS graduates across the globe.'),
  ('Vision', 'Building a connected, supportive, and impactful alumni network dedicated to educational upliftment and social harmony.'),
  ('CurrentCommitteePeriod', '2026-2027'),
  ('MembershipEnabled', 'TRUE'),
  ('AdminUsername', 'admin'),
  ('AdminPasswordHash', extensions.crypt('Aslamis@2026', extensions.gen_salt('bf', 10))),
  ('LogoUrl', '')
on conflict (key) do nothing;

-- ============================================================================
-- STORAGE BUCKET (replaces Drive folder "ASLAMIS Alumni Uploads")
-- Public read so photos render in the directory / cards; writes only via server.
-- ============================================================================
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('uploads', 'uploads', true, 4718592, array['image/*', 'application/pdf'])
on conflict (id) do nothing;
