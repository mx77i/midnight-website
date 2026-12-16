import Link from "next/link";
import type { ReactNode } from "react";
import { requireAdmin } from "@/lib/auth";
import { isEmailConfigured } from "@/lib/email/send";
import { publicMediaUrl } from "@/lib/public-data";
import { PageHeader } from "@/components/admin/PageHeader";
import { ActionForm, SubmitButton } from "@/components/admin/ActionForm";
import { ConfirmAction } from "@/components/admin/ConfirmAction";
import { MediaUpload } from "@/components/admin/MediaUpload";
import { MfaSetup } from "@/components/admin/MfaSetup";
import { Panel, PanelHeader } from "@/components/admin/ui";
import { Field, Input, Switch, Textarea } from "@/components/ui/Field";
import { buttonClass } from "@/components/ui/Button";
import { ChevronRight } from "@/components/ui/Icons";
import { addGalleryImage, purgeOldApplications, removeGalleryImage, saveSettings } from "@/app/admin/actions";

/** A labelled row: description on the left, control on the right (stacked on small screens). */
function Row({ label, htmlFor, hint, children, inline = false }: { label: string; htmlFor?: string; hint?: ReactNode; children: ReactNode; inline?: boolean }) {
  return (
    <div className={`px-5 py-5 sm:px-6 ${inline ? "flex items-start justify-between gap-6" : "grid gap-3 md:grid-cols-[minmax(0,15rem)_minmax(0,1fr)] md:gap-8"}`}>
      <div className="min-w-0">
        {htmlFor ? <label htmlFor={htmlFor} className="block cursor-pointer text-sm font-medium">{label}</label> : <p className="text-sm font-medium">{label}</p>}
        {hint && <p id={htmlFor ? `${htmlFor}-hint` : undefined} className="mt-1 text-small leading-snug text-mute">{hint}</p>}
      </div>
      <div className={inline ? "pt-0.5" : "min-w-0"}>{children}</div>
    </div>
  );
}

function ToggleRow({ name, label, hint, checked, disabled = false }: { name: string; label: string; hint?: ReactNode; checked: boolean; disabled?: boolean }) {
  return (
    <Row label={label} htmlFor={name} hint={disabled ? <>{hint ? <>{hint} </> : null}<span className="text-ivory-dim">Unavailable until email is configured.</span></> : hint} inline>
      <Switch id={name} name={name} defaultChecked={checked} disabled={disabled} describedBy={hint || disabled ? `${name}-hint` : undefined} />
      {/* A disabled checkbox is not submitted: keep the stored value instead of silently switching it off. */}
      {disabled && checked && <input type="hidden" name={name} value="on" />}
    </Row>
  );
}

export default async function SettingsPage() {
  const { supabase, user } = await requireAdmin();
  const [{ data: s }, { data: gallery }, { data: featured }] = await Promise.all([
    supabase.from("site_settings").select("*").eq("id", 1).single(),
    supabase.from("gallery_images").select("id, image_path, alt").order("sort_order"),
    supabase.from("events").select("id, title").eq("show_on_homepage", true).eq("status", "upcoming").limit(1).maybeSingle(),
  ]);
  const emailOn = isEmailConfigured();

  return (
    <div className="space-y-8">
      <PageHeader title="Settings" description={`Website content, membership and notifications. Signed in as ${user.email}.`} />

      <ActionForm action={saveSettings} submitLabel="Save settings" className="space-y-6">
        <Panel aria-labelledby="s-general">
          <PanelHeader id="s-general" title="General" description="Shown on the public website." />
          <div className="divide-y divide-line">
            <Row label="Contact email" htmlFor="contact_email" hint="Shown in the footer. Optional.">
              <Input id="contact_email" name="contact_email" type="email" defaultValue={s?.contact_email ?? ""} placeholder="hello@midnightclub.ae" />
            </Row>
            <Row label="Instagram URL" htmlFor="instagram_url" hint="Linked from the footer and the events section.">
              <Input id="instagram_url" name="instagram_url" type="url" defaultValue={s?.instagram_url ?? ""} placeholder="https://instagram.com/…" />
            </Row>
            <Row label="About text" htmlFor="about_text" hint="Two or three sentences. Leave empty to use the default copy.">
              <Textarea id="about_text" name="about_text" rows={4} maxLength={600} defaultValue={s?.about_text ?? ""} />
            </Row>
          </div>
        </Panel>

        <Panel aria-labelledby="s-membership">
          <PanelHeader id="s-membership" title="Membership" />
          <ToggleRow name="applications_open" label="Accept new applications" hint="When off, the application form is replaced by a short notice." checked={s?.applications_open ?? true} />
        </Panel>

        <Panel aria-labelledby="s-notifications">
          <PanelHeader id="s-notifications" title="Notifications" description="Emails to applicants and to you." />
          <div className="divide-y divide-line">
            <Row label="Email provider" inline hint={emailOn ? "Resend is connected. Emails are sent as configured below." : "No provider is configured, so no emails are sent. Add Resend keys in Vercel to enable these options (see the deployment guide)."}>
              <span className={`inline-flex h-7 items-center gap-2 whitespace-nowrap rounded-full border px-3 text-xs font-medium ${emailOn ? "border-ivory/40 text-ivory" : "border-line-strong text-mute"}`}>
                <span aria-hidden="true" className={`size-1.5 rounded-full ${emailOn ? "bg-ivory" : "border border-mute"}`} />
                {emailOn ? "Connected" : "Not configured"}
              </span>
            </Row>
            <ToggleRow name="email_applicants" label="Email applicants" hint="Confirmation on submission, and the outcome when you decide." checked={s?.email_applicants ?? true} disabled={!emailOn} />
            <ToggleRow name="notify_admin_on_application" label="Email me when a new application arrives" checked={s?.notify_admin_on_application ?? true} disabled={!emailOn} />
            <Row label="Send my notifications to" htmlFor="admin_notification_email" hint={emailOn ? "New-application emails are only sent when this is filled in." : "Saved for when email is configured."}>
              <Input id="admin_notification_email" name="admin_notification_email" type="email" defaultValue={s?.admin_notification_email ?? ""} />
            </Row>
          </div>
        </Panel>
      </ActionForm>

      <Panel aria-labelledby="s-content">
        <PanelHeader id="s-content" title="Content" description="What the homepage features." />
        <div className="divide-y divide-line">
          <Row label="Homepage event" inline hint={featured ? <>Featured now: <span className="text-ivory">{featured.title}</span></> : "No event is featured, so the homepage shows “Something is in the works.”"}>
            <Link href={featured ? `/admin/events/${featured.id}` : "/admin/events"} className={buttonClass("secondary", "sm")}>{featured ? "Edit event" : "Manage events"} <ChevronRight className="size-3.5" /></Link>
          </Row>
          <div className="px-5 py-5 sm:px-6">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <p className="text-sm font-medium">Gallery</p>
              <p className="text-small text-mute">{gallery?.length ?? 0} of 6 photos</p>
            </div>
            <p className="mt-1 text-small text-mute">Until you add a photo, the homepage shows licensed mood imagery, labelled as such.</p>
            {gallery?.length ? (
              <ul className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-3">
                {gallery.map((g) => (
                  <li key={g.id} className="group relative overflow-hidden rounded-[var(--radius-ctl)] border border-line">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={publicMediaUrl(g.image_path)} alt={g.alt} className="aspect-[4/3] w-full object-cover" />
                    <ActionForm action={removeGalleryImage} className="absolute right-2 top-2">
                      <input type="hidden" name="id" value={g.id} />
                      <button type="submit" className="rounded-[var(--radius-ctl)] bg-ink/80 px-2.5 py-1 text-xs text-ivory backdrop-blur-sm hover:bg-ink">Remove</button>
                    </ActionForm>
                  </li>
                ))}
              </ul>
            ) : null}
            {(gallery?.length ?? 0) < 6 && (
              <ActionForm action={addGalleryImage} resetOnSuccess className="mt-6 space-y-5 rounded-[var(--radius-ctl)] border border-line bg-ink p-4 sm:p-5">
                <MediaUpload folder="gallery" label="Add a photo" />
                <Field id="alt" label="Describe the photo" required hint="For screen readers, e.g. “Two GT3s on the Jebel Jais road at dawn”."><Input id="alt" name="alt" maxLength={200} /></Field>
                <SubmitButton label="Add to gallery" variant="secondary" />
              </ActionForm>
            )}
          </div>
        </div>
      </Panel>

      <Panel aria-labelledby="s-security">
        <PanelHeader id="s-security" title="Security" description="Two-factor authentication for this administrator account." />
        <div className="p-5 sm:p-6"><MfaSetup /></div>
      </Panel>

      <section aria-labelledby="s-data" className="flex flex-col gap-4 rounded-[var(--radius-panel)] border border-danger/20 px-5 py-5 sm:flex-row sm:items-center sm:justify-between sm:px-6">
        <div>
          <h2 id="s-data" className="text-body font-semibold">Data retention</h2>
          <p className="mt-1 max-w-xl text-sm text-mute">Delete rejected applications and their photos after 12 months, in line with the Privacy Policy.</p>
        </div>
        <ConfirmAction action={purgeOldApplications} hidden={{ months: "12" }} trigger="Delete old rejected applications" triggerVariant="danger"
          title="Delete old rejected applications?" body="Rejected applications decided more than 12 months ago, and their photos, will be permanently deleted. Abandoned photo uploads older than a day are cleaned up too." confirmLabel="Delete" confirmVariant="danger" />
      </section>
    </div>
  );
}
