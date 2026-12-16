import Link from "next/link";
import { requireAdmin } from "@/lib/auth";
import { isEmailConfigured } from "@/lib/email/send";
import { publicMediaUrl } from "@/lib/public-data";
import { PageHeader } from "@/components/admin/PageHeader";
import { ActionForm, SubmitButton } from "@/components/admin/ActionForm";
import { ConfirmAction } from "@/components/admin/ConfirmAction";
import { MediaUpload } from "@/components/admin/MediaUpload";
import { MfaSetup } from "@/components/admin/MfaSetup";
import { Field, Input, Textarea } from "@/components/ui/Field";
import { addGalleryImage, purgeOldApplications, removeGalleryImage, saveSettings } from "@/app/admin/actions";

function Section({ title, description, children }: { title: string; description?: string; children: React.ReactNode }) {
  return (
    <section className="grid gap-6 border-t border-line pt-10 lg:grid-cols-[16rem_1fr] lg:gap-12">
      <div><h2 className="eyebrow">{title}</h2>{description && <p className="mt-3 text-sm text-mute">{description}</p>}</div>
      <div className="min-w-0 max-w-2xl">{children}</div>
    </section>
  );
}

function Toggle({ name, label, hint, defaultChecked }: { name: string; label: string; hint?: string; defaultChecked: boolean }) {
  return (
    <label className="flex cursor-pointer items-start gap-3">
      <input type="checkbox" name={name} defaultChecked={defaultChecked} className="mt-1 size-4 accent-[#F4F0E9]" />
      <span><span className="block text-sm">{label}</span>{hint && <span className="block text-xs text-mute">{hint}</span>}</span>
    </label>
  );
}

export default async function SettingsPage() {
  const { supabase, user } = await requireAdmin();
  const [{ data: s }, { data: gallery }] = await Promise.all([
    supabase.from("site_settings").select("*").eq("id", 1).single(),
    supabase.from("gallery_images").select("id, image_path, alt").order("sort_order"),
  ]);
  const emailOn = isEmailConfigured();

  return (
    <div className="space-y-10">
      <PageHeader title="Settings" description={`Signed in as ${user.email}`} />

      <ActionForm action={saveSettings} submitLabel="Save settings" className="space-y-10">
        <Section title="Website" description="Shown on the public site.">
          <div className="space-y-6">
            <Toggle name="applications_open" label="Accept new applications" hint="When off, the application form is replaced by a short notice." defaultChecked={s?.applications_open ?? true} />
            <Field id="contact_email" label="Contact email" optional><Input id="contact_email" name="contact_email" type="email" defaultValue={s?.contact_email ?? ""} placeholder="hello@midnightclub.ae" /></Field>
            <Field id="instagram_url" label="Instagram URL" optional><Input id="instagram_url" name="instagram_url" type="url" defaultValue={s?.instagram_url ?? ""} placeholder="https://instagram.com/…" /></Field>
            <Field id="about_text" label="About text" optional hint="Two or three sentences. Leave empty to use the default copy.">
              <Textarea id="about_text" name="about_text" rows={4} maxLength={600} defaultValue={s?.about_text ?? ""} />
            </Field>
          </div>
        </Section>
        <Section title="Notifications" description={emailOn ? "Email provider connected." : "Email provider not configured: no emails are sent. See the deployment guide."}>
          <div className="space-y-6">
            <p className={`inline-flex items-center gap-2 border px-3 py-1.5 text-xs uppercase tracking-[0.14em] ${emailOn ? "border-ivory/60 text-ivory" : "border-line text-mute"}`}>
              Email {emailOn ? "configured" : "not configured"}
            </p>
            <Toggle name="email_applicants" label="Email applicants" hint="Confirmation on submission, and the outcome when you decide." defaultChecked={s?.email_applicants ?? true} />
            <Toggle name="notify_admin_on_application" label="Email me when a new application arrives" defaultChecked={s?.notify_admin_on_application ?? true} />
            <Field id="admin_notification_email" label="Send my notifications to" optional>
              <Input id="admin_notification_email" name="admin_notification_email" type="email" defaultValue={s?.admin_notification_email ?? ""} />
            </Field>
          </div>
        </Section>
      </ActionForm>

      <Section title="Homepage event" description="Choose the featured event from Events → “Show on the homepage”.">
        <Link href="/admin/events" className="text-sm underline underline-offset-4">Manage events</Link>
      </Section>

      <Section title="Gallery" description="Up to 6 photos. Until you add one, the homepage shows clearly labelled preview imagery.">
        {gallery?.length ? (
          <ul className="mb-8 grid grid-cols-2 gap-3 sm:grid-cols-3">
            {gallery.map((g) => (
              <li key={g.id} className="space-y-2">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={publicMediaUrl(g.image_path)} alt={g.alt} className="aspect-[4/3] w-full object-cover" />
                <ActionForm action={removeGalleryImage}>
                  <input type="hidden" name="id" value={g.id} />
                  <button type="submit" className="text-xs uppercase tracking-[0.16em] text-mute hover:text-ivory">Remove</button>
                </ActionForm>
              </li>
            ))}
          </ul>
        ) : null}
        {(gallery?.length ?? 0) < 6 && (
          <ActionForm action={addGalleryImage} resetOnSuccess className="space-y-5">
            <MediaUpload folder="gallery" label="Photo" />
            <Field id="alt" label="Describe the photo" required hint="For screen readers, e.g. “Two GT3s on the Jebel Jais road at dawn”."><Input id="alt" name="alt" maxLength={200} /></Field>
            <SubmitButton label="Add to gallery" />
          </ActionForm>
        )}
      </Section>

      <Section title="Security" description="Two-factor authentication for this administrator account.">
        <MfaSetup />
      </Section>

      <Section title="Data retention" description="Delete rejected applications and their photos after a period, in line with the Privacy Policy.">
        <ConfirmAction action={purgeOldApplications} hidden={{ months: "12" }} trigger="Delete rejected applications older than 12 months" triggerVariant="danger" triggerSize="md"
          title="Delete old rejected applications?" body="Rejected applications decided more than 12 months ago, and their photos, will be permanently deleted. Abandoned photo uploads older than a day are cleaned up too." confirmLabel="Delete" confirmVariant="danger" />
      </Section>
    </div>
  );
}
