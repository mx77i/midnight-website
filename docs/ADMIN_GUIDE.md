# 777 Car Club — Administrator guide

Everything is at **yourdomain/admin**. It works on your phone.

## Signing in
- Email + password, then the 6-digit code from your authenticator app (once two-factor is on).
- Turn two-factor on in **Settings → Security** on day one.
- Lost your phone? In the Supabase dashboard: Authentication → Users → your user → remove the MFA factor, then sign in and set it up again.

## Reviewing applications (Applications)
- The cards show **Pending**, **Approved**, **Rejected** counts straight from the database.
- Search by name, Instagram or vehicle; filter by status and Cars / Motorcycles.
- "Not listed" means the applicant typed a vehicle that is not in the catalogue. Review it yourself; nothing is auto-approved or auto-rejected.
- Open an applicant to see everything: photo (tap "Open original" for full size), Instagram and WhatsApp links, consents, history.
- **Approve** → becomes a member (no duplicates, even if you click twice), decision date recorded, approval email sent if email is set up.
- **Reject** → optional private note (only you see it), respectful email if email is set up.
- **Request more info** → write a message; it is emailed if email is set up. Otherwise copy it into WhatsApp yourself.
- If email is not configured, the confirmation message tells you so. Contact the applicant directly.
- **Private notes** can be saved on any application.
- **Delete application** permanently removes it and the photo (use for data deletion requests).

## Members
- Search, filter, open a member to edit vehicle details, notes, or mark **Inactive**.
- **Remove membership** deletes the member record (prefer Inactive if they may return).
- **Export CSV** downloads the current (filtered) list. Treat the file as private.

## Events
- **New event**: title, Dubai date/time, public location, private meeting details (never shown on the site), description, image.
- **Visibility**: Public shows the location on the homepage; Members only hides it.
- Tick **Show on the homepage** for the one event that appears as "The next drive". It shows only while status is Upcoming. With no featured event the homepage says "Something is in the works."
- Mark events Completed or Cancelled afterwards.

## Partners
- Simple list of garages, clubs and businesses with status Potential / Contacted / Active / Inactive and notes.

## Settings
- **Accept new applications**: switch off to close the form.
- Contact email, Instagram URL, About text (homepage).
- Notifications: email applicants, email you on new applications, and where to send yours.
- **Gallery**: up to 6 photos with a short description. Replaces the preview imagery.
- **Data retention**: deletes rejected applications older than 12 months and abandoned uploads. Run it every few months.

Every admin action is recorded in an audit log in the database (`admin_audit_log`).

## Stats, attendance and verification photos (added 17 Dec 2026)

- **Stats** (left menu) shows live figures: members by manufacturer, the models within each make, model years,
  event attendance, the most active members, nationalities, application outcomes, applications per month and how
  applicants heard about the club. Hover or tab onto a bar or slice to see its share.
- **Attendance:** open an event under Events, scroll to **Attendance**, tick who came and press **Save attendance**.
  Each member's page lists the events they attended.
- **Verification photos:** every new application includes the car's front and rear, the Mulkiya (front and back)
  and the driving licence (front and back). They appear on the application under **Verification photos**; click one
  to open it full size. Links expire after 10 minutes, so reload the page if one stops opening.
- **Nationality** is asked on the application, copied to the member on approval, and editable on the member page.
