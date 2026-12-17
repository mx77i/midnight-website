-- 777 Car Club — brand migration (additive, non-destructive)
--
-- What changes, and why:
--   1. applications.reference: new references use the 777 prefix ("777-2026-ABC123").
--      Existing "MAC-…" references stay valid; the check accepts both.
--   2. model_year (applications + members): classics older than 1950 can now apply.
--      The range only widens; no existing row can fail it.
--   3. applications.other_vehicle + vehicle_notes: the "Other / classic vehicle" route and
--      its optional explanation. Defaults keep every existing row exactly as it is.
--   4. events.category / capacity / published: event categories, optional capacity, and an
--      explicit publish switch so drafts never reach the website. Existing events that were
--      already public (featured on the homepage) are marked published; everything else
--      starts as a draft.
--   5. public_events(): sanitised list of published events for the new Events page
--      (members-only locations are never returned). public_homepage_event() now also
--      requires published = true.
--
-- Nothing is dropped, renamed or deleted. Rollback: docs/MIGRATION_777.md.

-- 1 + 2 + 3 · applications -------------------------------------------------------
alter table public.applications drop constraint if exists applications_reference_check;
alter table public.applications add constraint applications_reference_check
  check (reference ~ '^(MAC|777)-[0-9]{4}-[A-Z0-9]{6}$');

alter table public.applications drop constraint if exists applications_model_year_check;
alter table public.applications add constraint applications_model_year_check
  check (model_year between 1900 and 2100);

alter table public.members drop constraint if exists members_model_year_check;
alter table public.members add constraint members_model_year_check
  check (model_year between 1900 and 2100);

alter table public.applications
  add column if not exists other_vehicle boolean not null default false,
  add column if not exists vehicle_notes text check (char_length(vehicle_notes) <= 1000);

comment on column public.applications.other_vehicle is
  'Applicant chose "Other / classic vehicle": manufacturer and model were typed in. Always needs manual review.';
comment on column public.applications.model_not_listed is
  'Manufacturer/model is not an exact entry in the approved catalogue. Needs manual review.';

-- 4 · events ----------------------------------------------------------------------
alter table public.events
  add column if not exists category text
    check (category in ('drive', 'meet', 'private_event', 'collaboration', 'automotive_experience')),
  add column if not exists capacity integer check (capacity between 1 and 10000),
  add column if not exists published boolean not null default false;

-- Events that were already visible on the website stay visible.
update public.events set published = true where show_on_homepage and not published;

create index if not exists events_published_starts_idx on public.events (published, starts_at);

-- 5 · public read functions ---------------------------------------------------------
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
  where e.show_on_homepage and e.status = 'upcoming' and e.published
  limit 1;
$$;
grant execute on function public.public_homepage_event() to anon, authenticated;

create or replace function public.public_events()
returns table (
  id uuid, title text, starts_at timestamptz, location_name text,
  visibility public.event_visibility, description text, image_path text,
  status public.event_status, category text, capacity integer, featured boolean
)
language sql stable security definer set search_path = '' as $$
  select e.id, e.title, e.starts_at,
         case when e.visibility = 'public' then e.location_name else null end,
         e.visibility, e.description, e.image_path, e.status, e.category, e.capacity,
         e.show_on_homepage
  from public.events e
  where e.published and e.status <> 'cancelled'
  order by e.starts_at desc nulls first
  limit 200;
$$;
revoke all on function public.public_events() from public;
grant execute on function public.public_events() to anon, authenticated;
