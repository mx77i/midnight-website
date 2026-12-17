# Test report: 777 Car Club migration

Date: 17 Dec 2026 · Branch: `claude/project-thread-ggh0c9` · Environment: local Next.js 16.5.2 dev server and
production build, local Supabase stack (Docker), Chromium via Playwright. **Production was not touched**: only
read-only queries were run against the live Supabase project.

## Summary

| Check | Result |
|---|---|
| TypeScript (`tsc --noEmit`) | Pass, 0 errors |
| ESLint | Pass, 0 problems |
| Unit tests (Vitest) | **20 / 20 pass** |
| End-to-end tests (Playwright, desktop 1440 + mobile 390) | **47 pass, 1 skipped** (mobile-menu test is mobile-only and skips on desktop) |
| Accessibility (axe, WCAG 2 A/AA, serious + critical) | Pass on `/`, `/about`, `/club`, `/events`, `/gallery`, `/apply`, `/privacy`, `/rules`, `/admin/login` |
| Production build (`next build`) | Pass, 29 routes |
| Secret key in client bundles | None (scanned `.next/static` for the secret key value) |
| Migration forward, rollback, re-run | Pass (see `docs/MIGRATION_777.md` §2) |
| Horizontal overflow, console errors | None on public pages and admin pages at 1440 and 390 px |

## Public site

| Area | What was tested | Result |
|---|---|---|
| Navigation | Header links About, The Club, Events, Gallery; "Discover the club"; "Apply for membership"; legal links; mobile menu open, navigate, Escape | Pass |
| Branding | Page title, official 777 Car Club logo in header and footer, favicon and Apple icon, link-preview image | Pass (visual review) |
| Events | Empty state "The next drive is coming." on Home and Events when nothing is published; drafts never shown; published event shows category, date, location and capacity | Pass |
| Gallery | Preview imagery labelled as preview; admin upload appears publicly, removal takes it down | Pass |
| Reduced motion | No reveal animations, Lenis smooth scroll off | Pass |
| Skip link | First Tab lands on "Skip to content" | Pass |

## Application

| Scenario | Result |
|---|---|
| Step 1 blocks with clear errors (name, email, phone with country code); focus moves to the first error | Pass |
| UAE local mobile `050 555 0101` / `055 …` stored as `+97150…` / `+97155…`; UK number kept | Pass |
| Back keeps everything entered | Pass |
| Manufacturer list: exactly the 25 approved + "Other / classic vehicle" (26 options); "Nissan" shows the not-in-list hint | Pass |
| Approved catalogue (17 Dec): exact models per make (unit test checks the full list of makes, 109 models, and sample model lists); removed vehicles such as BMW "M3" or Abarth are rejected by the server but still accepted through the manual-review options | Pass |
| Dropdowns on desktop (1440 wide) and mobile (iPhone 13): makes list, Lamborghini and BMW model lists, model resets when the make changes | Pass |
| Model list depends on manufacturer and resets when manufacturer changes | Pass |
| Complete application: reference `777-YYYY-XXXXXX`, row stored as pending, photo stored privately under `incoming/` | Pass (desktop and mobile) |
| Same email while under review is refused with a clear message, data kept | Pass |
| "My model isn't listed" → "Your model" text field, stored with `model_not_listed = true` | Pass |
| Other / classic: manufacturer, model, 1955 model year, notes → `other_vehicle = true`, `model_not_listed = true`, `vehicle_notes` stored | Pass |
| Fake image (not really a JPG) rejected by the server, user returned to the vehicle step | Pass |
| API rejects bots (honeypot), oversized and SVG uploads, and non-approved manufacturers sent directly | Pass |
| Keyboard: comboboxes open, filter by typing, arrow keys and Enter select, Escape closes | Pass (Headless UI combobox pattern; exercised by the tests) |

## Admin

| Scenario | Result |
|---|---|
| Wrong password refused; signed-in non-admin gets no data; signed-out admin pages redirect to login; CSV export requires login | Pass |
| Two-factor: admin with TOTP has no data access until the code is verified | Pass |
| Dashboard counts match the database; "N vehicles need manual review" links to the filtered list | Pass |
| Applications search, status filter, "needs vehicle review" filter; old `/admin?q=…` links redirect | Pass |
| Approve creates exactly one member; reject with private note; request information requires a message | Pass |
| Events: new event is a draft and invisible publicly; publishing + featuring shows it on Events and Home | Pass |
| Gallery: upload, describe, add, remove | Pass (scripted check) |
| Members, Partners, Settings pages load without errors at desktop and mobile widths | Pass (visual review) |

## Database and security

| Check | Result |
|---|---|
| Public visitors cannot read private tables, insert applications directly, or download applicant photos | Pass |
| `anon` cannot call the decision function | Pass |
| `public_events()` and `public_homepage_event()` never return members-only locations or private meeting details | Pass |
| Draft events not returned by `public_events()` nor by a direct table read | Pass |
| Public sign-up disabled | Pass |

## Fixed during testing

- The searchable selects trapped the rest of the page while open (Headless UI "modal" default), hiding the Back
  button from assistive tech and the pointer. Made non-modal, which is also the correct combobox pattern.
- A decorative "777" behind the events empty state failed colour-contrast checks. It is now drawn with CSS content.
- The dashboard mentioned vehicles needing review but did not link to them. It now links to the filtered list.

## Not tested here

- The Vercel preview against production Supabase: production does not have the new migration yet, so on the preview
  the public pages work but **submitting an application will fail** until the migration is applied.
- Real email delivery (Resend not configured locally; templates covered by unit tests).
- Safari / iOS and Firefox (Chromium only in this environment).
