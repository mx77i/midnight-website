-- 777 Car Club — nationality, verification documents and event attendance (additive, non-destructive)
--
--   1. applications.nationality + six private image paths: car front/rear, Mulkiya (vehicle
--      registration) front/back, driving licence front/back. All nullable: applications sent
--      before this change keep working and simply show "not provided". New applications must
--      include them (enforced by the server route, which verifies every file).
--   2. members.nationality, copied from the application on approval (decide_application).
--   3. event_attendance: which members attended which event (admin-only), for the Stats page.
--
-- Nothing is dropped, renamed or deleted. Rollback: docs/MIGRATION_777.md.

-- 1 · applications ------------------------------------------------------------------
alter table public.applications
  add column if not exists nationality text check (nationality ~ '^[A-Z]{2}$'),
  add column if not exists car_front_path text check (car_front_path ~ '^incoming/'),
  add column if not exists car_rear_path text check (car_rear_path ~ '^incoming/'),
  add column if not exists mulkiya_front_path text check (mulkiya_front_path ~ '^incoming/'),
  add column if not exists mulkiya_back_path text check (mulkiya_back_path ~ '^incoming/'),
  add column if not exists licence_front_path text check (licence_front_path ~ '^incoming/'),
  add column if not exists licence_back_path text check (licence_back_path ~ '^incoming/');

comment on column public.applications.mulkiya_front_path is 'Private: vehicle registration card (front). Admin-only via signed URL.';
comment on column public.applications.licence_front_path is 'Private: driving licence (front). Admin-only via signed URL.';

-- 2 · members -------------------------------------------------------------------------
alter table public.members
  add column if not exists nationality text check (nationality ~ '^[A-Z]{2}$');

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
      vehicle_type, manufacturer, model, model_year, nationality, status)
    values (app.id, app.full_name, app.instagram, app.email, app.whatsapp,
      app.vehicle_type, app.manufacturer, app.model, app.model_year, app.nationality, 'active')
    on conflict (email) do update set
      application_id = excluded.application_id,
      full_name = excluded.full_name,
      instagram = excluded.instagram,
      whatsapp = excluded.whatsapp,
      vehicle_type = excluded.vehicle_type,
      manufacturer = excluded.manufacturer,
      model = excluded.model,
      model_year = excluded.model_year,
      nationality = coalesce(excluded.nationality, public.members.nationality),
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

-- 3 · event attendance --------------------------------------------------------------------
create table if not exists public.event_attendance (
  event_id uuid not null references public.events (id) on delete cascade,
  member_id uuid not null references public.members (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (event_id, member_id)
);
create index if not exists event_attendance_member_idx on public.event_attendance (member_id);
alter table public.event_attendance enable row level security;
drop policy if exists "admin full access" on public.event_attendance;
create policy "admin full access" on public.event_attendance
  for all to authenticated using (public.is_admin()) with check (public.is_admin());
revoke all on public.event_attendance from anon;
