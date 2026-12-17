# 777 Car Club — website, applications & admin

A 777 Group company. Next.js 16 · React 19 · TypeScript · Tailwind CSS 4 · Supabase (Postgres, Auth, Storage) · Resend (optional email) · Vercel.

| Route | What it is |
|---|---|
| `/` | Home: hero, introduction, pillars, upcoming events (or the empty state), how membership works |
| `/about`, `/club` | About the club; what membership is and how it works |
| `/events` | Published events (drafts never appear), with "The next drive is coming" when none |
| `/gallery` | Club photography with a keyboard-accessible viewer (preview imagery until real photos are uploaded) |
| `/apply` | Three-step membership application with searchable manufacturer/model, private photo upload |
| `/privacy`, `/rules` | Privacy Policy and Club Rules |
| `/admin/login` | Administrator sign in (password + optional TOTP two-factor) |
| `/admin` | Dashboard · Applications · Members · Events · Gallery · Partners · Settings |

See also: [`docs/MIGRATION_777.md`](docs/MIGRATION_777.md) (database migration and rollback) · [`docs/TEST_REPORT_777.md`](docs/TEST_REPORT_777.md) · [`docs/ADMIN_GUIDE.md`](docs/ADMIN_GUIDE.md) · [`docs/SECURITY_REVIEW.md`](docs/SECURITY_REVIEW.md) · [`.env.example`](.env.example)

---

## Before launch

1. Both 777 database migrations are applied to production (`docs/MIGRATION_777.md`). Merge and deploy this branch so the live site uses them.
2. Real 777 Car Club photography (hero + gallery). Current imagery is licensed Unsplash preview photography (`public/images/photo/CREDITS.md`); the gallery switches to your uploads automatically.
3. The vehicle catalogue in `src/lib/vehicles.ts` is the approved one (25 manufacturers, 109 models, plus "Other / classic vehicle" and "My model isn't listed" for manual review).
4. A vector (SVG) master of the 777 Car Club logo. Current files are transparent PNGs made from `brand-masters/777_Car_Club-original.png`.
5. Your real Instagram URL and contact email (Admin → Settings), Resend sender name, and Supabase Auth email templates.
6. Legal review of `/privacy` and `/rules`.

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

> **Already done (16 Dec 2026):** project `midnight-club` (technical name kept on purpose) (ref `rlxrbbkaupysrojwbkci`, Mumbai, free tier) has the full schema, RLS and storage buckets applied. Start at step 3. If you later run `supabase link` + `db push`, first run `npx supabase migration list` and, if the two local migrations show as not applied, mark them with `npx supabase migration repair --status applied 20261216000000 20261216000100`.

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
2. Create an API key, set `RESEND_API_KEY` and `EMAIL_FROM="777 Car Club <hello@yourdomain>"` in Vercel, redeploy.
3. In Admin → Settings, set "Send my notifications to" and confirm the toggles.

Templates: application received, approved, rejected, more information requested, and new-application notice to the admin (`src/lib/email/templates.ts`). Nothing is ever reported as sent unless the provider accepted it.

### 4. After launch

- Sign in, go to **Settings → Security**, and turn on two-factor.
- Fill in contact email and Instagram URL.
- Upload real gallery photos; the preview imagery then disappears automatically.

---

## Design system (777)

- **Type:** Host Grotesk for headlines, UI and reading (`display`, `title` utilities, sentence case); Newsreader serif used selectively for editorial lines (`editorial`). Both via `next/font`.
- **Colour:** Obsidian `#08090B`, Carbon `#131518` (surfaces `#1A1D21`, `#22262B`), Ivory `#F4F0E9`, Titanium `#858B93`, and Champagne Gold `#D6B078` as a restrained accent (focus rings, active states, rules, review flags). No gradients, glass or neon.
- **Radii:** 6px controls (`--radius-ctl`), 10px panels and dialogs (`--radius-panel`).
- **Logo:** official 777 Car Club artwork only (`public/brand/777-car-club-lockup.png`, `777-mark.png`), via `src/components/Logo.tsx`.
- **Motion:** Lenis smooth scrolling on the public site plus CSS transitions (hero settle, step fades, combobox). All off under `prefers-reduced-motion`.
- **Admin kit:** `src/components/admin/ui.tsx`, `PageHeader`, `SidePanel`, `PublishBadge`, `StatusBadge`.

## Project layout

```
src/app/                 routes (landing, apply, legal, admin, API)
src/app/admin/actions.ts all privileged mutations (server actions, each re-checks admin)
src/app/api/apply/       public application endpoints (validation, rate limit, file verification)
src/lib/                 validation, vehicle catalogue, email, auth gate, formatting, CSV
src/components/          UI primitives, site header/footer, admin components
supabase/migrations/     database schema, RLS policies, storage buckets, functions
scripts/                 create-admin, seed-dev (local only)
docs/                    admin guide, security review, 777 migration + rollback, test report
tests/                   unit (Vitest) and end-to-end (Playwright + axe)
brand-masters/           original supplied logo files (untouched)
```

Edit the vehicle catalogue in `src/lib/vehicles.ts` (one central file: the approved 25 manufacturers and their exact models; change it only with approval). Unlisted models and "Other / classic vehicle" entries are accepted and flagged for manual review.
