# MIDNIGHT Automotive Club — website, applications & admin

Next.js 16 · React 19 · TypeScript · Tailwind CSS 4 · Supabase (Postgres, Auth, Storage) · Resend (optional email) · Vercel.

| Route | What it is |
|---|---|
| `/` | Landing page: hero, About, pillars, The Next Drive, gallery, join CTA |
| `/apply` | Membership application (single page, private photo upload) |
| `/privacy`, `/rules` | Privacy Policy and Club Rules |
| `/admin/login` | Administrator sign in (password + optional TOTP two-factor) |
| `/admin` | Applications · Members · Events · Partners · Settings |

See also: [`docs/ADMIN_GUIDE.md`](docs/ADMIN_GUIDE.md) · [`docs/SECURITY_REVIEW.md`](docs/SECURITY_REVIEW.md) · [`.env.example`](.env.example)

---

## What is done, and what needs your accounts

**Built and verified locally** (against a real local Supabase stack, 17 unit + 35 end-to-end tests):
landing page, application form with validation and private photo upload, server-side file checks, duplicate and spam protection, admin login with MFA enforcement in the database, approve / reject / request-info workflow creating members, members search/filter/edit/CSV export, events (homepage feature, members-only location hiding), partners, settings, gallery, data-retention purge, audit log, all five email templates (sent to a mock provider).

**Needs your configuration before launch** (nothing below has been created or deployed):

1. A Supabase project (free tier works) — URL + keys.
2. A Vercel project and domain.
3. A Resend account with a verified sending domain (optional; without it the site works and the dashboard says "email not configured").
4. Your real Instagram URL and contact email (entered in Admin → Settings).
5. Real MIDNIGHT photography (hero + gallery). Current imagery is licensed Unsplash photography used as mood imagery (see `public/images/photo/CREDITS.md`); the gallery switches to your uploads automatically.
6. Vector masters of the logo and monogram (current files are transparent PNGs made from the supplied rasters).
7. Legal review of `/privacy` and `/rules` by a UAE professional (see notes in `src/app/privacy/page.tsx`).

---

## Local development

Requirements: Node 20+, Docker (for the local Supabase stack).

```bash
npm install
npx supabase start          # local Postgres/Auth/Storage; applies supabase/migrations
cp .env.example .env.local  # fill with the values `supabase start` prints (API URL, publishable + secret keys)
npm run admin:create -- you@example.com 'a-long-unique-password'
npm run seed:dev            # optional: fictional sample applications (refuses to run on non-local DBs)
npm run dev                 # http://localhost:3000
```

Tests:

```bash
npm run typecheck && npm run lint
npm test                    # unit tests (validation, file sniffing, CSV, emails, time zones)
npm run test:e2e            # needs `npm run dev` + local Supabase running; set CHROME_PATH if Playwright browsers aren't installed
```

---

## Deployment (Supabase + Vercel)

### 1. Supabase

> **Already done (16 Dec 2026):** project `midnight-club` (ref `rlxrbbkaupysrojwbkci`, Mumbai, free tier) has the full schema, RLS and storage buckets applied. Start at step 3. If you later run `supabase link` + `db push`, first run `npx supabase migration list` and, if the two local migrations show as not applied, mark them with `npx supabase migration repair --status applied 20261216000000 20261216000100`.

1. Create a project at supabase.com (region close to the UAE, e.g. Frankfurt or Mumbai).
2. Link and push the schema:
   ```bash
   npx supabase login
   npx supabase link --project-ref <your-project-ref>
   npx supabase db push        # applies supabase/migrations (tables, RLS, buckets, functions)
   ```
   Production starts empty: no seed data is pushed.
3. **Authentication → Sign In / Providers:** turn **off** "Allow new users to sign up". Email provider stays on.
4. **Authentication → Multi-Factor:** enable **TOTP** (Authenticator app).
5. **Authentication → URL Configuration:** Site URL = `https://your-domain`.
6. Create the administrator (from your computer, with production values in a temporary env file):
   ```bash
   node --env-file=.env.production.local scripts/create-admin.mjs founder@yourdomain 'long-unique-password'
   ```
7. Check **Advisors → Security** shows no errors.

### 2. Vercel

1. Import the repository into Vercel (framework: Next.js, defaults are fine).
2. Add the environment variables from `.env.example` (Production + Preview):
   `NEXT_PUBLIC_SITE_URL`, `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`, `SUPABASE_SECRET_KEY`, `RATE_LIMIT_SALT`, and optionally `RESEND_API_KEY`, `EMAIL_FROM`, `EMAIL_REPLY_TO`.
3. Deploy, then add your domain.

### 3. Email (optional, Resend)

1. Create a Resend account, add and verify your domain (DNS records).
2. Create an API key, set `RESEND_API_KEY` and `EMAIL_FROM="MIDNIGHT <hello@yourdomain>"` in Vercel, redeploy.
3. In Admin → Settings, set "Send my notifications to" and confirm the toggles.

Templates: application received, approved, rejected, more information requested, and new-application notice to the admin (`src/lib/email/templates.ts`). Nothing is ever reported as sent unless the provider accepted it.

### 4. After launch

- Sign in, go to **Settings → Security**, and turn on two-factor.
- Fill in contact email and Instagram URL.
- Upload real gallery photos; the preview imagery then disappears automatically.

---

## Design system (V2)

- **Type:** Archivo (variable, Google Fonts via `next/font`), one family at two widths: expanded (`display` utility, uppercase) for headlines, normal width for reading and UI. `title` is the semi-expanded UI title style; `meta` is small uppercase metadata, used sparingly.
- **Colour:** `#08090B` ink, `#111215` / `#17191C` / `#1D1F23` surfaces, `#F4F0E9` ivory, `#A1A3A7` / `#8A8C91` secondary text, `#292B2F` / `#3A3D42` lines. No accent colour. Status is shown by label + glyph shape + fill, never colour alone (`StatusBadge`).
- **Radii:** 4px controls (`--radius-ctl`), 8px admin panels and dialogs (`--radius-panel`); photography on the public site is square-cornered.
- **Admin kit:** `src/components/admin/ui.tsx` (Panel, PanelHeader, EmptyState, Segmented filters, Thumb, DefinitionRows), `PageHeader`, `SidePanel` (right-hand dialog, used for Add partner).
- **Motion:** CSS only (no animation libraries): one hero load sequence, photo reveals, `@starting-style` dialog transitions. All disabled under `prefers-reduced-motion`.

## Project layout

```
src/app/                 routes (landing, apply, legal, admin, API)
src/app/admin/actions.ts all privileged mutations (server actions, each re-checks admin)
src/app/api/apply/       public application endpoints (validation, rate limit, file verification)
src/lib/                 validation, vehicle catalogue, email, auth gate, formatting, CSV
src/components/          UI primitives, site header/footer, admin components
supabase/migrations/     database schema, RLS policies, storage buckets, functions
scripts/                 create-admin, seed-dev (local only)
tests/                   unit (Vitest) and end-to-end (Playwright + axe)
brand-masters/           original supplied logo files (untouched)
```

Edit the vehicle list in `src/lib/vehicles.ts`. It is a convenience list only: anything else can be entered as "not listed" and is flagged for manual review.
