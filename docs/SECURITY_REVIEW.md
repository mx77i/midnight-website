# Security review — 777 Car Club (originally reviewed as MIDNIGHT, 16 Dec 2026)

> 17 Dec 2026 update for the 777 rebrand: no RLS policy changed. New public surface: `public_events()` (SECURITY DEFINER, returns published events only, members-only locations as null, never private meeting details); covered by end-to-end tests. New applicant fields `other_vehicle` and `vehicle_notes` are written only by the server route with the secret key, as before.

Scope: Next.js app (public site, `/api/apply*`, `/admin/*`, server actions), Supabase schema/RLS/storage (`supabase/migrations`).
Standard: OWASP ASVS L1–L2 (personal data, photos). Jurisdiction: UAE (Federal Decree-Law 45/2021, PDPL) — legal review still open.
Method: code review; SQL checks on RLS and SECURITY DEFINER privileges; `supabase db lint`; `npm audit --omit=dev` (0 vulnerabilities); client bundle secret scan; automated access tests against local Supabase (anonymous, signed-in non-admin, admin at AAL1 vs AAL2).

## Summary
No Critical or High findings remain. One Medium issue was found and fixed during the review. Remaining items are hardening or configuration that require production accounts.

| ID | Title | Severity | Status |
|----|-------|----------|--------|
| SEC-01 | `decide_application` executable by `anon` via default privileges (function itself refused non-admins) | Medium → fixed | Closed (revoked; verified `anon` has no EXECUTE) |
| SEC-02 | Text tertiary colour below WCAG contrast | Low (a11y) | Closed |
| SEC-03 | No script CSP (only frame-ancestors/object-src/base-uri/form-action) | Low | Open: add nonce-based CSP if third-party scripts are ever added |
| SEC-04 | Admin-uploaded public images keep EXIF metadata | Low | Open: strip GPS before uploading event/gallery photos |
| SEC-05 | Leaked-password protection is a Supabase paid feature | Low | Open: use a long unique password + TOTP |
| SEC-06 | Email domain SPF/DKIM/DMARC | Info | Configure when Resend is set up |

## Controls verified
- RLS enabled on every public table; all private tables admin-only; `anon` reads return nothing (tested).
- `is_admin()` requires an `admins` row **and** AAL2 when the admin has a verified TOTP factor (tested: password-only session gets no data).
- Public sign-up disabled; no admin registration path (tested).
- Applicant photos: private bucket, 10 MB / image MIME limits at the bucket, uploads only via one-time signed URLs, magic-byte verification on the server, non-images deleted (tested); admin views via 10-minute signed URLs, never through the public image optimiser.
- Server-side zod validation of every field; path-traversal-safe photo paths; honeypot + minimum fill time; IP-hash rate limits (8 uploads, 3 applications per hour); idempotent submission key; one open application per email (tested).
- Members-only event locations are never returned by the public function (tested).
- Secret key only in server modules guarded by `server-only`; not present in client bundles.
- Every admin page and server action re-checks admin on the server; database enforces again.
- Decisions are transactional (row lock, member upsert on unique email) and audit-logged.
- CSV export neutralises spreadsheet formulas; email templates escape user content (unit tested).
- Security headers: HSTS, X-Frame-Options DENY, nosniff, Referrer-Policy, Permissions-Policy, baseline CSP; `/admin` is `no-store` and `noindex`.

## Not tested
Production configuration (Supabase/Vercel/Resend accounts), real HEIC files from an iPhone, load testing.
