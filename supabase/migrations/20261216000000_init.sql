-- MIDNIGHT Automotive Club — initial schema
-- Principles:
--   * Public visitors (anon role) can read NOTHING directly. The only public reads are two
--     SECURITY DEFINER functions that return sanitized data (site settings + homepage event)
--     and the gallery list.
--   * Applications are written by the server using the secret key, after validation.
--   * Every private table is readable/writable only by an administrator (is_admin()).
--   * is_admin() also enforces MFA: an admin who has enrolled a TOTP factor must be at AAL2.

create extension if not exists citext with schema extensions;

-- ---------------------------------------------------------------------------
-- Types
-- ---------------------------------------------------------------------------
create type public.vehicle_type as enum ('car', 'motorcycle');
create type public.application_status as enum ('pending', 'info_requested', 'approved', 'rejected');
create type public.member_status as enum ('active', 'inactive');
create type public.event_status as enum ('upcoming', 'completed', 'cancelled');
create type public.event_visibility as enum ('public', 'members');
create type public.partner_status as enum ('potential', 'contacted', 'active', 'inactive');

-- ---------------------------------------------------------------------------
-- Admins + authorization helper
-- ---------------------------------------------------------------------------
create table public.admins (
  user_id uuid primary key references auth.users (id) on delete cascade,
  created_at timestamptz not null default now()
);
alter table public.admins enable row level security;
-- No policies: only the secret key (server / SQL editor) manages admins.

create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (select 1 from public.admins a where a.user_id = auth.uid())
     and (
       coalesce(auth.jwt() ->> 'aal', 'aal1') = 'aal2'
       or not exists (
         select 1 from auth.mfa_factors f
         where f.user_id = auth.uid() and f.status = 'verified'
       )
     );
$$;
revoke all on function public.is_admin() from public;
grant execute on function public.is_admin() to authenticated, anon;

-- ---------------------------------------------------------------------------
-- updated_at helper
-- ---------------------------------------------------------------------------
create or replace function public.touch_updated_at()
returns trigger language plpgsql set search_path = '' as $$
begin
  new.updated_at := now();
  return new;
end $$;
revoke execute on function public.touch_updated_at() from public, anon, authenticated;

-- ---------------------------------------------------------------------------
-- Applications
-- ---------------------------------------------------------------------------
create table public.applications (
  id uuid primary key default gen_random_uuid(),
  reference text not null unique check (reference ~ '^MAC-[0-9]{4}-[A-Z0-9]{6}$'),
  submission_key uuid not null unique,
  full_name text not null check (char_length(full_name) between 2 and 120),
  instagram text not null check (instagram ~ '^[a-z0-9._]{1,30}$'),
  email extensions.citext not null check (char_length(email) <= 254),
  whatsapp text not null check (whatsapp ~ '^\+[1-9][0-9]{6,14}$'),
  vehicle_type public.vehicle_type not null,
  manufacturer text not null check (char_length(manufacturer) between 1 and 60),
  model text not null check (char_length(model) between 1 and 80),
  model_not_listed boolean not null default false,
  model_year smallint not null check (model_year between 1950 and 2100),
  photo_path text not null unique,
  modifications text check (char_length(modifications) <= 1000),
  referral_source text check (char_length(referral_source) <= 200),
  rules_accepted_at timestamptz not null,
  privacy_accepted_at timestamptz not null,
  marketing_opt_in boolean not null default false,
  status public.application_status not null default 'pending',
  submitted_at timestamptz not null default now(),
  decided_at timestamptz,
  admin_notes text check (char_length(admin_notes) <= 4000),
  decision_note text check (char_length(decision_note) <= 2000),   -- private internal note (e.g. rejection reason)
  info_request_message text check (char_length(info_request_message) <= 2000),
  updated_at timestamptz not null default now()
);
create index applications_status_submitted_idx on public.applications (status, submitted_at desc);
create index applications_submitted_idx on public.applications (submitted_at desc);
-- One open application per email address (duplicate-submission protection).
create unique index applications_one_open_per_email
  on public.applications (email) where status in ('pending', 'info_requested');
create trigger applications_touch before update on public.applications
  for each row execute function public.touch_updated_at();
alter table public.applications enable row level security;
create policy "admin full access" on public.applications
  for all to authenticated using (public.is_admin()) with check (public.is_admin());

-- ---------------------------------------------------------------------------
-- Members
-- ---------------------------------------------------------------------------
create table public.members (
  id uuid primary key default gen_random_uuid(),
  application_id uuid unique references public.applications (id) on delete set null,
  full_name text not null check (char_length(full_name) between 2 and 120),
  instagram text not null check (instagram ~ '^[a-z0-9._]{1,30}$'),
  email extensions.citext not null unique,
  whatsapp text not null,
  vehicle_type public.vehicle_type not null,
  manufacturer text not null,
  model text not null,
  model_year smallint not null check (model_year between 1950 and 2100),
  status public.member_status not null default 'active',
  joined_at timestamptz not null default now(),
  notes text check (char_length(notes) <= 4000),
  updated_at timestamptz not null default now()
);
create index members_joined_idx on public.members (joined_at desc);
create trigger members_touch before update on public.members
  for each row execute function public.touch_updated_at();
alter table public.members enable row level security;
create policy "admin full access" on public.members
  for all to authenticated using (public.is_admin()) with check (public.is_admin());

-- ---------------------------------------------------------------------------
-- Events
-- ---------------------------------------------------------------------------
create table public.events (
  id uuid primary key default gen_random_uuid(),
  title text not null check (char_length(title) between 2 and 120),
  starts_at timestamptz,
  location_name text check (char_length(location_name) <= 160),      -- shown publicly for public events
  location_details text check (char_length(location_details) <= 1000), -- never shown publicly
  visibility public.event_visibility not null default 'public',
  description text check (char_length(description) <= 2000),
  image_path text,
  status public.event_status not null default 'upcoming',
  show_on_homepage boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create unique index events_single_homepage on public.events (show_on_homepage) where show_on_homepage;
create trigger events_touch before update on public.events
  for each row execute function public.touch_updated_at();
alter table public.events enable row level security;
create policy "admin full access" on public.events
  for all to authenticated using (public.is_admin()) with check (public.is_admin());

-- ---------------------------------------------------------------------------
-- Partners
-- ---------------------------------------------------------------------------
create table public.partners (
  id uuid primary key default gen_random_uuid(),
  business_name text not null check (char_length(business_name) between 1 and 120),
  contact_person text check (char_length(contact_person) <= 120),
  email extensions.citext check (char_length(email) <= 254),
  phone text check (char_length(phone) <= 40),
  instagram text check (char_length(instagram) <= 60),
  category text check (char_length(category) <= 60),
  notes text check (char_length(notes) <= 4000),
  status public.partner_status not null default 'potential',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create trigger partners_touch before update on public.partners
  for each row execute function public.touch_updated_at();
alter table public.partners enable row level security;
create policy "admin full access" on public.partners
  for all to authenticated using (public.is_admin()) with check (public.is_admin());

-- ---------------------------------------------------------------------------
-- Settings (single row)
-- ---------------------------------------------------------------------------
create table public.site_settings (
  id smallint primary key default 1 check (id = 1),
  contact_email text check (char_length(contact_email) <= 254),
  instagram_url text check (instagram_url is null or instagram_url ~ '^https://(www\.)?instagram\.com/'),
  applications_open boolean not null default true,
  about_text text check (char_length(about_text) <= 600),
  admin_notification_email text check (char_length(admin_notification_email) <= 254),
  notify_admin_on_application boolean not null default true,
  email_applicants boolean not null default true,
  updated_at timestamptz not null default now()
);
insert into public.site_settings (id) values (1);
create trigger site_settings_touch before update on public.site_settings
  for each row execute function public.touch_updated_at();
alter table public.site_settings enable row level security;
create policy "admin read" on public.site_settings for select to authenticated using (public.is_admin());
create policy "admin update" on public.site_settings for update to authenticated
  using (public.is_admin()) with check (public.is_admin());

-- ---------------------------------------------------------------------------
-- Gallery (homepage, max ~6 images, public bucket)
-- ---------------------------------------------------------------------------
create table public.gallery_images (
  id uuid primary key default gen_random_uuid(),
  image_path text not null,
  alt text not null check (char_length(alt) between 1 and 200),
  sort_order smallint not null default 0,
  created_at timestamptz not null default now()
);
alter table public.gallery_images enable row level security;
create policy "public read" on public.gallery_images for select to anon, authenticated using (true);
create policy "admin write" on public.gallery_images for all to authenticated
  using (public.is_admin()) with check (public.is_admin());

-- ---------------------------------------------------------------------------
-- Audit log + rate limiting
-- ---------------------------------------------------------------------------
create table public.admin_audit_log (
  id bigint generated always as identity primary key,
  actor uuid references auth.users (id) on delete set null,
  action text not null,
  entity text not null,
  entity_id text,
  details jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);
create index admin_audit_log_created_idx on public.admin_audit_log (created_at desc);
alter table public.admin_audit_log enable row level security;
create policy "admin read" on public.admin_audit_log for select to authenticated using (public.is_admin());
create policy "admin insert" on public.admin_audit_log for insert to authenticated
  with check (public.is_admin() and actor = auth.uid());

-- Hashed (salted) client identifiers only — never raw IP addresses.
create table public.submission_attempts (
  id bigint generated always as identity primary key,
  client_hash text not null,
  kind text not null,
  created_at timestamptz not null default now()
);
create index submission_attempts_lookup on public.submission_attempts (client_hash, kind, created_at desc);
alter table public.submission_attempts enable row level security;
-- No policies: server (secret key) only.

-- ---------------------------------------------------------------------------
-- Public read functions (sanitized)
-- ---------------------------------------------------------------------------
create or replace function public.public_site_settings()
returns table (contact_email text, instagram_url text, applications_open boolean, about_text text)
language sql stable security definer set search_path = '' as $$
  select s.contact_email, s.instagram_url, s.applications_open, s.about_text
  from public.site_settings s where s.id = 1;
$$;
grant execute on function public.public_site_settings() to anon, authenticated;

create or replace function public.public_homepage_event()
returns table (
  title text, starts_at timestamptz, location_name text, visibility public.event_visibility,
  description text, image_path text
)
language sql stable security definer set search_path = '' as $$
  select e.title, e.starts_at,
         case when e.visibility = 'public' then e.location_name else null end,
         e.visibility, e.description, e.image_path
  from public.events e
  where e.show_on_homepage and e.status = 'upcoming'
  limit 1;
$$;
grant execute on function public.public_homepage_event() to anon, authenticated;

-- ---------------------------------------------------------------------------
-- Application decisions (transactional, admin-only)
-- ---------------------------------------------------------------------------
create or replace function public.decide_application(
  p_application_id uuid,
  p_decision public.application_status,
  p_note text default null,
  p_message text default null
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  app public.applications%rowtype;
  member_id uuid;
begin
  if not public.is_admin() then
    raise exception 'not authorized' using errcode = '42501';
  end if;
  if p_decision not in ('approved', 'rejected', 'info_requested') then
    raise exception 'invalid decision';
  end if;

  select * into app from public.applications where id = p_application_id for update;
  if not found then
    raise exception 'application not found' using errcode = 'P0002';
  end if;
  if app.status = p_decision and p_decision <> 'info_requested' then
    return jsonb_build_object('changed', false, 'status', app.status);
  end if;

  if p_decision = 'info_requested' and coalesce(btrim(p_message), '') = '' then
    raise exception 'a message is required when requesting more information';
  end if;

  update public.applications set
    status = p_decision,
    decided_at = case when p_decision in ('approved', 'rejected') then now() else decided_at end,
    decision_note = coalesce(p_note, decision_note),
    info_request_message = case when p_decision = 'info_requested' then p_message else info_request_message end
  where id = p_application_id;

  if p_decision = 'approved' then
    insert into public.members (application_id, full_name, instagram, email, whatsapp,
      vehicle_type, manufacturer, model, model_year, status)
    values (app.id, app.full_name, app.instagram, app.email, app.whatsapp,
      app.vehicle_type, app.manufacturer, app.model, app.model_year, 'active')
    on conflict (email) do update set
      application_id = excluded.application_id,
      full_name = excluded.full_name,
      instagram = excluded.instagram,
      whatsapp = excluded.whatsapp,
      vehicle_type = excluded.vehicle_type,
      manufacturer = excluded.manufacturer,
      model = excluded.model,
      model_year = excluded.model_year,
      status = 'active'
    returning id into member_id;
  elsif app.status = 'approved' then
    -- Reversing an approval: deactivate (never silently delete) the linked member.
    update public.members set status = 'inactive' where application_id = app.id;
  end if;

  insert into public.admin_audit_log (actor, action, entity, entity_id, details)
  values (auth.uid(), 'application.' || p_decision::text, 'application', app.id::text,
          jsonb_build_object('reference', app.reference, 'from', app.status, 'member_id', member_id));

  return jsonb_build_object('changed', true, 'status', p_decision, 'member_id', member_id);
end $$;
revoke all on function public.decide_application(uuid, public.application_status, text, text) from public, anon;
grant execute on function public.decide_application(uuid, public.application_status, text, text) to authenticated;

-- ---------------------------------------------------------------------------
-- Storage buckets
-- ---------------------------------------------------------------------------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values
  ('application-photos', 'application-photos', false, 10485760,
     array['image/jpeg', 'image/png', 'image/heic', 'image/heif']),
  ('site-media', 'site-media', true, 10485760,
     array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do nothing;

-- application-photos: private. Uploads happen only through server-issued signed upload URLs.
create policy "admin read application photos" on storage.objects for select to authenticated
  using (bucket_id = 'application-photos' and public.is_admin());
create policy "admin delete application photos" on storage.objects for delete to authenticated
  using (bucket_id = 'application-photos' and public.is_admin());

-- site-media: public read (via public URL); only admins write.
create policy "admin write site media" on storage.objects for insert to authenticated
  with check (bucket_id = 'site-media' and public.is_admin());
create policy "admin update site media" on storage.objects for update to authenticated
  using (bucket_id = 'site-media' and public.is_admin());
create policy "admin delete site media" on storage.objects for delete to authenticated
  using (bucket_id = 'site-media' and public.is_admin());

-- Lock down default privileges on new tables for anon.
revoke all on all tables in schema public from anon;
grant select on public.gallery_images to anon;
