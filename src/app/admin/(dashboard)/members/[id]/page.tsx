import Link from "next/link";
import { notFound } from "next/navigation";
import { z } from "zod";
import { requireAdmin } from "@/lib/auth";
import { formatDate, instagramUrl, whatsappUrl } from "@/lib/format";
import { ActionForm } from "@/components/admin/ActionForm";
import { ConfirmAction } from "@/components/admin/ConfirmAction";
import { StatusBadge } from "@/components/admin/StatusBadge";
import { Field, Input, Select, Textarea } from "@/components/ui/Field";
import { ArrowLeft, ArrowUpRight } from "@/components/ui/Icons";
import { removeMember, updateMember } from "@/app/admin/actions";

export default async function MemberDetail({ params }: PageProps<"/admin/members/[id]">) {
  const { id } = await params;
  if (!z.uuid().safeParse(id).success) notFound();
  const { supabase } = await requireAdmin();
  const { data: m } = await supabase.from("members").select("*").eq("id", id).maybeSingle();
  if (!m) notFound();

  return (
    <div className="space-y-10">
      <Link href="/admin/members" className="inline-flex items-center gap-2 text-xs uppercase tracking-[0.18em] text-mute hover:text-ivory"><ArrowLeft /> Members</Link>
      <div>
        <p className="eyebrow">Member since {formatDate(m.joined_at)}</p>
        <h1 className="mt-3 text-2xl font-normal sm:text-3xl">{m.full_name}</h1>
        <div className="mt-4 flex flex-wrap items-center gap-4 text-sm">
          <StatusBadge status={m.status} />
          <a href={instagramUrl(m.instagram)} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 text-mute hover:text-ivory">@{m.instagram} <ArrowUpRight /></a>
          <a href={whatsappUrl(m.whatsapp)} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 text-mute hover:text-ivory">WhatsApp <ArrowUpRight /></a>
          <a href={`mailto:${m.email}`} className="text-mute hover:text-ivory">{m.email}</a>
          {m.application_id && <Link href={`/admin/applications/${m.application_id}`} className="text-mute underline underline-offset-4 hover:text-ivory">Original application</Link>}
        </div>
      </div>

      <ActionForm action={updateMember} submitLabel="Save member" className="max-w-3xl space-y-6 border-t border-line pt-10">
        <input type="hidden" name="id" value={m.id} />
        <div className="grid gap-6 sm:grid-cols-2">
          <Field id="full_name" label="Name" required><Input id="full_name" name="full_name" defaultValue={m.full_name} required /></Field>
          <Field id="instagram" label="Instagram" required><Input id="instagram" name="instagram" defaultValue={m.instagram} required /></Field>
          <Field id="whatsapp" label="WhatsApp" required><Input id="whatsapp" name="whatsapp" type="tel" defaultValue={m.whatsapp} required /></Field>
          <Field id="status" label="Membership status" required>
            <Select id="status" name="status" defaultValue={m.status}><option value="active">Active</option><option value="inactive">Inactive</option></Select>
          </Field>
        </div>
        <p className="eyebrow border-t border-line pt-6">Vehicle</p>
        <div className="grid gap-6 sm:grid-cols-2">
          <Field id="vehicle_type" label="Type" required>
            <Select id="vehicle_type" name="vehicle_type" defaultValue={m.vehicle_type}><option value="car">Car</option><option value="motorcycle">Motorcycle</option></Select>
          </Field>
          <Field id="model_year" label="Year" required><Input id="model_year" name="model_year" type="number" min={1950} max={2100} defaultValue={m.model_year} required /></Field>
          <Field id="manufacturer" label="Manufacturer" required><Input id="manufacturer" name="manufacturer" defaultValue={m.manufacturer} required /></Field>
          <Field id="model" label="Model" required><Input id="model" name="model" defaultValue={m.model} required /></Field>
        </div>
        <Field id="notes" label="Private notes" optional><Textarea id="notes" name="notes" rows={4} defaultValue={m.notes ?? ""} maxLength={4000} /></Field>
      </ActionForm>

      <section className="border-t border-line pt-10">
        <h2 className="eyebrow">Remove membership</h2>
        <p className="mt-3 max-w-xl text-sm text-mute">Deletes this member record. Prefer marking the member inactive if they may return. The original application, if any, is kept.</p>
        <div className="mt-5">
          <ConfirmAction action={removeMember} hidden={{ id: m.id }} trigger="Remove membership" triggerVariant="danger"
            title={`Remove ${m.full_name}?`} body="This permanently deletes the member record." confirmLabel="Remove" confirmVariant="danger" />
        </div>
      </section>
    </div>
  );
}
