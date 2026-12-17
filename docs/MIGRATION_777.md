# Database migration: MIDNIGHT to 777 Car Club

Migration file: [`supabase/migrations/20261217000000_car_club_777.sql`](../supabase/migrations/20261217000000_car_club_777.sql)

**Status: applied to production on 16 Dec 2026, 23:35 UTC (17 Dec, 03:35 Dubai)**, with the owner's approval, on the
live project `midnight-club` (ref `rlxrbbkaupysrojwbkci`). It is recorded there as version `20261216233554 car_club_777`.
The repository file is `20261217000000`, so before any `supabase db push` run
`npx supabase migration repair --status applied 20261216000000 20261216000100 20261217000000`. The file is
idempotent, so re-running it would also be harmless.

A copy of the live data and the old definitions was saved first (logical snapshot, kept outside the repository
because it holds personal data). Verified afterwards: both applications are unchanged (`MAC-` references,
`other_vehicle = false`, no notes), 5 new columns, the new checks, `public_events()` callable by visitors, 1 admin
and 2 stored photos still there, and no new security advisor findings beyond the expected `public_events()` notice.

## 1. Audit of the live project (read-only, 16 Dec 2026)

| Item | Live value |
|---|---|
| Applications | 2 (both `MAC-…` references, model years 2022 or newer, both cars, neither "not listed") |
| Members, events, gallery images, partners | 0 each |
| Administrators | 1 |
| Audit log rows | 1 |
| Applied migrations | `20261216155743 init`, `20261216155804 revoke_is_admin_from_anon` |
| Edge functions | none |
| Storage buckets | `application-photos` (private), `site-media` (public) — unchanged |
| Security advisors | INFO "RLS enabled, no policy" on `admins` and `submission_attempts` (intentional: service-role only). WARN on SECURITY DEFINER functions (intentional: sanitised public reads and the admin decision RPC). WARN "leaked password protection disabled" (dashboard setting, see below). |

Technical identifiers that contain the old name (the Supabase project name `midnight-club`, the repository name
`midnight-website`, the local Docker project id) are **not** renamed. They are invisible to visitors and renaming them
would break links, deployments and credentials.

## 2. What the migration does

Everything is additive. Nothing is dropped, renamed, deleted or reset, and no RLS policy changes.

| Change | Effect on the 2 live applications |
|---|---|
| `applications.reference` check accepts `MAC-…` **and** `777-…` | None. Old references stay valid; new ones use `777-`. |
| `model_year` range 1950–2100 → **1900**–2100 (applications and members) | None. The range only widens. |
| New `applications.other_vehicle boolean not null default false` | Both get `false`. |
| New `applications.vehicle_notes text` (≤ 1000 chars) | Both get `null`. |
| New `events.category`, `events.capacity`, `events.published` (default `false`) | No events exist. Any event already featured on the homepage is backfilled to `published = true`, so nothing that was public disappears. |
| Index `events_published_starts_idx` | — |
| `public_homepage_event()` now also requires `published` | Drafts can never reach the homepage. |
| New `public_events()` (SECURITY DEFINER, `anon` + `authenticated` execute) | Sanitised list for the Events page: only published, non-cancelled events; members-only locations returned as `null`; private meeting details never returned. |

The migration is idempotent (`if not exists`, `create or replace`): running it twice is harmless.

### Verified locally

Run inside a transaction that was rolled back, against the local stack with two `MAC-` applications and a featured
event inserted to mirror production:

- rollback → old schema restored (5 new columns gone, `public_events` gone);
- forward migration → 5 columns added, both applications kept with `other_vehicle = false` and `vehicle_notes = null`,
  both `MAC-` references still valid, featured event published, non-featured event left as a draft,
  `anon` can call `public_events()`;
- forward migration a second time → succeeds (idempotent).

Plus end-to-end tests: drafts are not returned by `public_events()` or by a direct table read as `anon`;
members-only locations and private details are never returned publicly.

## 3. Applying it to production (after approval)

1. **Back up first.** Supabase dashboard → Database → Backups (free tier keeps daily backups; also download one), or
   `pg_dump` with the connection string.
2. Apply the file once, by one of:
   - Supabase dashboard → SQL Editor → paste the whole file → Run; or
   - `npx supabase db push` **only after** `npx supabase migration list` shows the two existing migrations as
     applied. The live versions (`20261216155743`, `20261216155804`) differ from the repository file names
     (`20261216000000`, `20261216000100`), so first run
     `npx supabase migration repair --status applied 20261216000000 20261216000100`, or `db push` will try to
     re-run the initial schema.
3. Check: `select count(*) from applications;` still returns 2; Advisors → Security shows no new errors.
4. Then promote the Vercel deployment (or merge the PR).

**Order matters.** The new application form writes `other_vehicle` and `vehicle_notes`, and the Events page calls
`public_events()`. Until the migration runs, the preview or production site can render the public pages (the
Events page shows the empty state) but **new applications will fail to save**. Apply the migration before or together
with the production deployment.

## 4. Rollback

### Option A — code-only (recommended)

Redeploy the previous Vercel deployment. The old code works with the new schema: it never reads the new columns,
and `MAC-` references are still accepted. One difference: events featured by the old admin after this point would
need `published = true` to appear on the homepage (`update public.events set published = true where show_on_homepage;`).

### Option B — full schema rollback

Restores the 16 Dec schema exactly. It drops the new columns, so export them first if they hold anything useful
(event categories/capacity/publish state, classic-vehicle notes). It refuses to run, and changes nothing, if any
`777-` reference or pre-1950 vehicle exists: those rows would break the old checks, and the script never deletes
or edits applications.

```sql
begin;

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

drop function if exists public.public_events();
drop index if exists public.events_published_starts_idx;

alter table public.events drop column if exists published, drop column if exists capacity, drop column if exists category;
alter table public.applications drop column if exists vehicle_notes, drop column if exists other_vehicle;

alter table public.applications drop constraint applications_reference_check;
alter table public.applications add constraint applications_reference_check check (reference ~ '^MAC-[0-9]{4}-[A-Z0-9]{6}$');
alter table public.applications drop constraint applications_model_year_check;
alter table public.applications add constraint applications_model_year_check check (model_year between 1950 and 2100);
alter table public.members drop constraint members_model_year_check;
alter table public.members add constraint members_model_year_check check (model_year between 1950 and 2100);

commit;
```

Tested locally: with only `MAC-` rows it restores the old schema; with `777-` rows present it stops at the reference
check and the transaction leaves everything as it was.

## 5. Not changed (on purpose)

- Storage buckets and files (`application-photos`, `site-media`): names and contents unchanged.
- Auth users and the administrator account: untouched.
- Supabase project name/ref, Vercel project, repository name, domain.
- Supabase Auth email templates and sender name: these live in the dashboard (Authentication → Emails) and still say
  whatever they said before. Update them by hand if they mention MIDNIGHT.

---

# Second migration: nationality, verification photos, event attendance

Migration file: [`supabase/migrations/20261217150000_documents_attendance.sql`](../supabase/migrations/20261217150000_documents_attendance.sql)

**Status: applied to production on 17 Dec 2026, 17:02 UTC**, with the owner's approval, recorded there as version
`20261217170208 documents_attendance`. Checked afterwards: both existing applications unchanged (new columns `null`),
`event_attendance` exists with RLS on and no anon access, `decide_application` copies nationality, 1 admin, 2 stored files.
Before any `supabase db push`, also run `npx supabase migration repair --status applied 20261217150000`.

Additive, like the first. Nothing is dropped, renamed or deleted.

| Change | Effect on existing data |
|---|---|
| `applications.nationality` (ISO code) and six private image paths: `car_front_path`, `car_rear_path`, `mulkiya_front_path`, `mulkiya_back_path`, `licence_front_path`, `licence_back_path` | All nullable. Existing applications get `null` and the admin shows "Not provided". New applications must include all of them (enforced and verified by the server). |
| `members.nationality` | Nullable. Filled on approval from the application, editable on the member page. |
| `decide_application()` | Same as before, plus it copies `nationality` into the member record. |
| New table `event_attendance (event_id, member_id)` | Admin-only (RLS: `is_admin()`), no anon access. Rows are removed automatically if the event or member is deleted. |

The document images go into the existing **private** `application-photos` bucket under `incoming/`, through the same
one-time signed upload URLs as the vehicle photo, and are checked byte-by-byte on the server. They are visible only
to signed-in administrators through 10-minute signed links. Deleting an application, and the 12-month retention
purge, remove them too; the abandoned-upload cleanup now treats a file as in use if any of the seven columns points
at it. The upload rate limit rose from 8 to 40 per hour per connection, because each application now uploads 7 images.

## Rollback (second migration)

Option A (code-only) works here too: the previous code ignores the new columns and table. Option B:

```sql
begin;
-- Restore decide_application() exactly as in 20261216000000_init.sql (without nationality), then:
drop table if exists public.event_attendance;
alter table public.members drop column if exists nationality;
alter table public.applications
  drop column if exists licence_back_path, drop column if exists licence_front_path,
  drop column if exists mulkiya_back_path, drop column if exists mulkiya_front_path,
  drop column if exists car_rear_path, drop column if exists car_front_path,
  drop column if exists nationality;
commit;
```

This drops attendance records, nationalities and the links to document images (the image files stay in storage
until removed). Export them first if they matter.
