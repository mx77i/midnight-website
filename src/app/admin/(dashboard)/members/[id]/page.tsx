import Link from "next/link";
import { notFound } from "next/navigation";
import { z } from "zod";
import { requireAdmin } from "@/lib/auth";
import { formatDate, instagramUrl, whatsappUrl } from "@/lib/format";
import { ActionForm } from "@/components/admin/ActionForm";
import { ConfirmAction } from "@/components/admin/ConfirmAction";
import { StatusBadge } from "@/components/admin/StatusBadge";
import { Field, Input, Select, Textarea } from "@/components/ui/Field";
import { ArrowUpRight } from "@/components/ui/Icons";
import { PageHeader } from "@/components/admin/PageHeader";
import { BackLink, Panel, PanelHeader } from "@/components/admin/ui";
import { removeMember, updateMember } from "@/app/admin/actions";
import { COUNTRIES } from "@/lib/countries";

export default async function MemberDetail({ params }: PageProps<"/admin/members/[id]">) {
  const { id } = await params;
  if (!z.uuid().safeParse(id).success) notFound();
  const { supabase } = await requireAdmin();
  const { data: m } = await supabase.from("members").select("*").eq("id", id).maybeSingle();
  if (!m) notFound();
  const { data: attended } = await supabase.from("event_attendance")
    .select("event_id, events(id, title, starts_at)").eq("member_id", id)
    .returns<{ event_id: string; events: { id: string; title: string; starts_at: string | null } | null }[]>();
  const events = (attended ?? []).flatMap((r) => (r.events ? [r.events] : []))
    .sort((a, b) => (b.starts_at ?? "").localeCompare(a.starts_at ?? ""));

  const link = "inline-flex items-center gap-1 text-sm text-mute transition-colors hover:text-ivory";
  return (
    <div className="space-y-8">
      <PageHeader back={<BackLink href="/admin/members">Members</BackLink>} title={m.full_name}
        meta={<>
          <StatusBadge status={m.status} />
          <span className="text-sm text-mute">Member since {formatDate(m.joined_at)}</span>
          <span aria-hidden="true" className="text-line-strong max-sm:hidden">/</span>
          <a href={instagramUrl(m.instagram)} target="_blank" rel="noopener noreferrer" className={link}>@{m.instagram} <ArrowUpRight /></a>
          <a href={whatsappUrl(m.whatsapp)} target="_blank" rel="noopener noreferrer" className={link}>WhatsApp <ArrowUpRight /></a>
          <a href={`mailto:${m.email}`} className={link}>{m.email}</a>
          {m.application_id && <Link href={`/admin/applications/${m.application_id}`} className="text-sm text-ivory underline decoration-line-strong underline-offset-4 hover:decoration-ivory">Original application</Link>}
        </>} />

      <ActionForm action={updateMember} submitLabel="Save member" className="max-w-3xl space-y-6">
        <input type="hidden" name="id" value={m.id} />
        <Panel>
          <PanelHeader title="Member" />
          <div className="grid gap-6 p-5 sm:grid-cols-2 sm:p-6">
            <Field id="full_name" label="Name" required><Input id="full_name" name="full_name" defaultValue={m.full_name} required /></Field>
            <Field id="instagram" label="Instagram" required><Input id="instagram" name="instagram" defaultValue={m.instagram} required /></Field>
            <Field id="whatsapp" label="WhatsApp" required><Input id="whatsapp" name="whatsapp" type="tel" defaultValue={m.whatsapp} required /></Field>
            <Field id="nationality" label="Nationality" optional>
              <Select id="nationality" name="nationality" defaultValue={m.nationality ?? ""}>
                <option value="">Not set</option>
                {COUNTRIES.map(([c, n]) => <option key={c} value={c}>{n}</option>)}
              </Select>
            </Field>
            <Field id="status" label="Membership status" required>
              <Select id="status" name="status" defaultValue={m.status}><option value="active">Active</option><option value="inactive">Inactive</option></Select>
            </Field>
          </div>
        </Panel>
        <Panel>
          <PanelHeader title="Vehicle" />
          <div className="grid gap-6 p-5 sm:grid-cols-2 sm:p-6">
            <Field id="vehicle_type" label="Type" required>
              <Select id="vehicle_type" name="vehicle_type" defaultValue={m.vehicle_type}><option value="car">Car</option><option value="motorcycle">Motorcycle</option></Select>
            </Field>
            <Field id="model_year" label="Year" required><Input id="model_year" name="model_year" type="number" min={1900} max={2100} defaultValue={m.model_year} required /></Field>
            <Field id="manufacturer" label="Manufacturer" required><Input id="manufacturer" name="manufacturer" defaultValue={m.manufacturer} required /></Field>
            <Field id="model" label="Model" required><Input id="model" name="model" defaultValue={m.model} required /></Field>
          </div>
        </Panel>
        <Panel>
          <PanelHeader title="Private notes" description="Only visible to administrators." />
          <div className="p-5 sm:p-6">
            <label htmlFor="notes" className="sr-only">Private notes</label>
            <Textarea id="notes" name="notes" rows={4} defaultValue={m.notes ?? ""} maxLength={4000} />
          </div>
        </Panel>
      </ActionForm>

      <Panel className="max-w-3xl" aria-labelledby="h-attended">
        <PanelHeader id="h-attended" title="Events attended" description={`${events.length} ${events.length === 1 ? "event" : "events"}. Mark attendance on each event's page.`} />
        {events.length ? (
          <ul className="divide-y divide-line">
            {events.map((e) => (
              <li key={e.id}>
                <Link href={`/admin/events/${e.id}`} className="flex items-center justify-between gap-4 px-5 py-3.5 text-sm hover:bg-ink-3 sm:px-6">
                  <span className="text-ivory">{e.title}</span>
                  <span className="text-mute">{e.starts_at ? formatDate(e.starts_at) : "Date to be announced"}</span>
                </Link>
              </li>
            ))}
          </ul>
        ) : (
          <p className="px-5 py-5 text-sm text-mute sm:px-6">No attendance recorded yet.</p>
        )}
      </Panel>

      <section className="flex max-w-3xl flex-col gap-4 rounded-[var(--radius-panel)] border border-danger/20 px-5 py-5 sm:flex-row sm:items-center sm:justify-between sm:px-6">
        <div>
          <h2 className="text-body font-semibold">Remove membership</h2>
          <p className="mt-1 max-w-xl text-sm text-mute">Deletes this member record. Prefer marking the member inactive if they may return. The original application, if any, is kept.</p>
        </div>
        <ConfirmAction action={removeMember} hidden={{ id: m.id }} trigger="Remove membership" triggerVariant="danger"
          title={`Remove ${m.full_name}?`} body="This permanently deletes the member record." confirmLabel="Remove" confirmVariant="danger" />
      </section>
    </div>
  );
}
