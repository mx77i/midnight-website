import Link from "next/link";
import { notFound } from "next/navigation";
import { z } from "zod";
import { requireAdmin } from "@/lib/auth";
import { signedPhotoUrls } from "@/lib/admin-data";
import { formatDateTime, instagramUrl, whatsappUrl } from "@/lib/format";
import { StatusBadge } from "@/components/admin/StatusBadge";
import { PrivatePhoto } from "@/components/admin/PrivatePhoto";
import { DecisionButtons } from "@/components/admin/DecisionButtons";
import { ActionForm } from "@/components/admin/ActionForm";
import { ConfirmAction } from "@/components/admin/ConfirmAction";
import { Textarea } from "@/components/ui/Field";
import { ArrowLeft, ArrowUpRight } from "@/components/ui/Icons";
import { deleteApplication, saveApplicationNotes } from "@/app/admin/actions";

export default async function ApplicationDetail({ params }: PageProps<"/admin/applications/[id]">) {
  const { id } = await params;
  if (!z.uuid().safeParse(id).success) notFound();
  const { supabase } = await requireAdmin();
  const { data: a } = await supabase.from("applications").select("*").eq("id", id).maybeSingle();
  if (!a) notFound();
  const [photos, { data: history }, { data: member }] = await Promise.all([
    signedPhotoUrls(supabase, [a.photo_path]),
    supabase.from("admin_audit_log").select("action, created_at").eq("entity", "application").eq("entity_id", id).order("created_at", { ascending: false }).limit(20),
    supabase.from("members").select("id").eq("application_id", id).maybeSingle(),
  ]);
  const photo = photos.get(a.photo_path) ?? null;

  const rows: [string, React.ReactNode][] = [
    ["Full name", a.full_name],
    ["Instagram", <a key="ig" href={instagramUrl(a.instagram)} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1.5 underline-offset-4 hover:underline">@{a.instagram} <ArrowUpRight /></a>],
    ["Email", <a key="em" href={`mailto:${a.email}`} className="break-all underline-offset-4 hover:underline">{a.email}</a>],
    ["WhatsApp", <a key="wa" href={whatsappUrl(a.whatsapp)} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1.5 tabular-nums underline-offset-4 hover:underline">{a.whatsapp} <ArrowUpRight /></a>],
    ["Vehicle type", a.vehicle_type === "car" ? "Car" : "Motorcycle"],
    ["Manufacturer", a.manufacturer],
    ["Model", <>{a.model}{a.model_not_listed && <span className="ml-2 border border-line px-1.5 py-0.5 text-[0.625rem] uppercase tracking-[0.14em] text-mute">Not in catalogue · manual review</span>}</>],
    ["Year", a.model_year],
    ["Modifications", a.modifications || <span className="text-faint">None given</span>],
    ["Heard about us", a.referral_source || <span className="text-faint">Not given</span>],
    ["Submitted", formatDateTime(a.submitted_at)],
    ["Decision date", formatDateTime(a.decided_at)],
    ["Reference", <span key="ref" className="tracking-[0.1em]">{a.reference}</span>],
    ["Consents", <>Rules and privacy accepted {formatDateTime(a.privacy_accepted_at)}<br /><span className="text-mute">Marketing emails: {a.marketing_opt_in ? "yes" : "no"}</span></>],
  ];

  return (
    <div className="space-y-10">
      <Link href="/admin" className="inline-flex items-center gap-2 text-xs uppercase tracking-[0.18em] text-mute hover:text-ivory"><ArrowLeft /> Applications</Link>

      <div className="flex flex-col gap-6 md:flex-row md:items-end md:justify-between">
        <div>
          <p className="eyebrow">Application {a.reference}</p>
          <h1 className="mt-3 text-2xl font-normal sm:text-3xl">{a.full_name}</h1>
          <div className="mt-4 flex items-center gap-3"><StatusBadge status={a.status} />{member && <Link href={`/admin/members/${member.id}`} className="text-sm text-mute underline underline-offset-4 hover:text-ivory">View member</Link>}</div>
        </div>
        <div className="grid grid-cols-2 gap-2 sm:flex sm:flex-wrap">
          <DecisionButtons id={a.id} name={a.full_name} status={a.status} withInfo />
        </div>
      </div>

      {a.status === "info_requested" && a.info_request_message && (
        <div className="border border-dashed border-line-strong p-5 text-sm">
          <p className="eyebrow">Information requested</p>
          <p className="mt-3 whitespace-pre-line text-ivory/85">{a.info_request_message}</p>
        </div>
      )}

      <div className="grid gap-10 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)]">
        <div className="space-y-4">
          <PrivatePhoto src={photo} alt={`${a.manufacturer} ${a.model} submitted by ${a.full_name}`} className="aspect-[4/3] w-full bg-ink-3" />
          {photo && <a href={photo} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1.5 text-xs uppercase tracking-[0.16em] text-mute hover:text-ivory">Open original <ArrowUpRight /></a>}
        </div>
        <dl className="divide-y divide-line border-y border-line text-sm">
          {rows.map(([k, v]) => (
            <div key={k} className="grid grid-cols-[8.5rem_1fr] gap-4 py-3">
              <dt className="text-mute">{k}</dt>
              <dd className="min-w-0 text-ivory">{v}</dd>
            </div>
          ))}
        </dl>
      </div>

      <section aria-labelledby="notes" className="grid gap-10 border-t border-line pt-10 lg:grid-cols-2">
        <div>
          <h2 id="notes" className="eyebrow">Private notes</h2>
          <ActionForm action={saveApplicationNotes} submitLabel="Save notes" className="mt-4">
            <input type="hidden" name="id" value={a.id} />
            <label htmlFor="admin_notes" className="sr-only">Private notes</label>
            <Textarea id="admin_notes" name="admin_notes" rows={5} maxLength={4000} defaultValue={a.admin_notes ?? ""} placeholder="Only visible to you." />
          </ActionForm>
          {a.decision_note && (
            <p className="mt-6 text-sm text-mute"><span className="text-ivory">Decision note:</span> {a.decision_note}</p>
          )}
        </div>
        <div>
          <h2 className="eyebrow">History</h2>
          <ol className="mt-4 space-y-2 text-sm">
            <li className="flex justify-between gap-4"><span>Submitted</span><span className="text-mute">{formatDateTime(a.submitted_at)}</span></li>
            {(history ?? []).map((h, i) => (
              <li key={i} className="flex justify-between gap-4"><span className="capitalize">{h.action.replace(/^(application|email)\./, (m: string) => (m === "email." ? "Email: " : "")).replace(/_/g, " ")}</span><span className="text-mute">{formatDateTime(h.created_at)}</span></li>
            ))}
          </ol>
        </div>
      </section>

      <section className="border-t border-line pt-10">
        <h2 className="eyebrow">Data</h2>
        <p className="mt-3 max-w-xl text-sm text-mute">Permanently delete this application and its photo, for example after a data deletion request. Member records are kept separately.</p>
        <div className="mt-5">
          <ConfirmAction action={deleteApplication} hidden={{ id: a.id }} trigger="Delete application" triggerVariant="danger"
            title="Delete permanently?" body="The application and its photo will be erased. This cannot be undone." confirmLabel="Delete" confirmVariant="danger" />
        </div>
      </section>
    </div>
  );
}
