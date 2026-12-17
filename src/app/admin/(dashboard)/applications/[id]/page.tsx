import Link from "next/link";
import { notFound } from "next/navigation";
import { z } from "zod";
import { requireAdmin } from "@/lib/auth";
import { signedPhotoUrls } from "@/lib/admin-data";
import { DOCUMENTS } from "@/lib/validation";
import { countryName } from "@/lib/countries";
import { Flag } from "@/components/ui/Flag";
import { formatDateTime, instagramUrl, whatsappUrl } from "@/lib/format";
import { StatusBadge } from "@/components/admin/StatusBadge";
import { PrivatePhoto } from "@/components/admin/PrivatePhoto";
import { DecisionButtons } from "@/components/admin/DecisionButtons";
import { ActionForm } from "@/components/admin/ActionForm";
import { ConfirmAction } from "@/components/admin/ConfirmAction";
import { Textarea } from "@/components/ui/Field";
import { ArrowUpRight, CarIcon, LockIcon } from "@/components/ui/Icons";
import { PageHeader } from "@/components/admin/PageHeader";
import { BackLink, DefinitionRows, Panel, PanelHeader } from "@/components/admin/ui";
import { deleteApplication, saveApplicationNotes } from "@/app/admin/actions";

export default async function ApplicationDetail({ params }: PageProps<"/admin/applications/[id]">) {
  const { id } = await params;
  if (!z.uuid().safeParse(id).success) notFound();
  const { supabase } = await requireAdmin();
  const { data: a } = await supabase.from("applications").select("*").eq("id", id).maybeSingle();
  if (!a) notFound();
  const [photos, { data: history }, { data: member }] = await Promise.all([
    signedPhotoUrls(supabase, [a.photo_path, ...DOCUMENTS.map((d) => a[d.column] as string | null).filter((p): p is string => !!p)]),
    supabase.from("admin_audit_log").select("action, created_at").eq("entity", "application").eq("entity_id", id).order("created_at", { ascending: false }).limit(20),
    supabase.from("members").select("id").eq("application_id", id).maybeSingle(),
  ]);
  const photo = photos.get(a.photo_path) ?? null;

  const open = a.status === "pending" || a.status === "info_requested";
  const link = "inline-flex items-center gap-1.5 underline-offset-4 decoration-line-strong hover:underline";

  const applicant: [string, React.ReactNode][] = [
    ["Full name", a.full_name],
    ["Instagram", <a key="ig" href={instagramUrl(a.instagram)} target="_blank" rel="noopener noreferrer" className={link}>@{a.instagram} <ArrowUpRight /></a>],
    ["Email", <a key="em" href={`mailto:${a.email}`} className={`break-all ${link}`}>{a.email}</a>],
    ["WhatsApp", <a key="wa" href={whatsappUrl(a.whatsapp)} target="_blank" rel="noopener noreferrer" className={`tabular-nums ${link}`}>{a.whatsapp} <ArrowUpRight /></a>],
    ["Nationality", a.nationality ? <span className="inline-flex items-center gap-2"><Flag code={a.nationality} />{countryName(a.nationality)}</span> : <span className="text-faint">Not given (applied before this was asked)</span>],
    ["Heard about us", a.referral_source || <span className="text-faint">Not given</span>],
  ];
  const vehicle: [string, React.ReactNode][] = [
    ...(a.vehicle_type === "motorcycle" ? [["Type", "Motorcycle"] as [string, React.ReactNode]] : []),
    ["Manufacturer", <>{a.manufacturer}{a.other_vehicle && <ReviewFlag>Other / classic vehicle, typed by the applicant</ReviewFlag>}</>],
    ["Model", <>{a.model}{a.model_not_listed && !a.other_vehicle && <ReviewFlag>Not in the catalogue, review manually</ReviewFlag>}</>],
    ["Year", a.model_year],
    ...(a.other_vehicle ? [["About the car", a.vehicle_notes ? <span className="whitespace-pre-line">{a.vehicle_notes}</span> : <span className="text-faint">No explanation given</span>] as [string, React.ReactNode]] : []),
    ["Modifications", a.modifications ? <span className="whitespace-pre-line">{a.modifications}</span> : <span className="text-faint">None given</span>],
  ];
  const record: [string, React.ReactNode][] = [
    ["Reference", <span key="ref" className="tabular-nums tracking-[0.06em]">{a.reference}</span>],
    ["Submitted", formatDateTime(a.submitted_at)],
    ["Decision date", a.decided_at ? formatDateTime(a.decided_at) : <span className="text-faint">Not decided</span>],
    ["Consents", <>Rules and privacy accepted {formatDateTime(a.privacy_accepted_at)}<br /><span className="text-mute">Marketing emails: {a.marketing_opt_in ? "yes" : "no"}</span></>],
  ];

  return (
    <div className="space-y-8">
      <PageHeader
        back={<BackLink href="/admin/applications">Applications</BackLink>}
        title={a.full_name}
        meta={<>
          <StatusBadge status={a.status} />
          <span className="text-sm text-mute">{a.reference}</span>
          {a.model_not_listed && <span className="inline-flex h-6 items-center rounded-full border border-gold/50 px-2.5 text-xs font-medium text-gold">Vehicle needs review</span>}
          <span aria-hidden="true" className="text-line-strong max-sm:hidden">/</span>
          <span className="text-sm text-mute">Submitted {formatDateTime(a.submitted_at)}</span>
          {member && <Link href={`/admin/members/${member.id}`} className="text-sm text-ivory underline decoration-line-strong underline-offset-4 hover:decoration-ivory">View member</Link>}
        </>}
      />

      {a.status === "info_requested" && a.info_request_message && (
        <div className="rounded-[var(--radius-panel)] border border-dashed border-line-strong px-5 py-4 text-sm">
          <p className="font-medium">Information requested from the applicant</p>
          <p className="mt-2 whitespace-pre-line text-ivory-dim">{a.info_request_message}</p>
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_21rem] lg:items-start xl:grid-cols-[minmax(0,1fr)_24rem] xl:gap-8">
        {/* On small screens the two columns dissolve so the decision sits right under the photo. */}
        <div className="max-lg:contents lg:space-y-6">
          <Panel className="overflow-hidden max-lg:order-1" aria-label="Vehicle photo">
            <PrivatePhoto src={photo} alt={`${a.manufacturer} ${a.model} submitted by ${a.full_name}`} className="aspect-[16/9] w-full bg-ink-3" />
            <div className="flex flex-wrap items-center justify-between gap-3 px-5 py-4 sm:px-6">
              <p className="flex items-center gap-3">
                <CarIcon className="text-faint" />
                <span className="title text-lg">{a.model_year} {a.manufacturer} {a.model}</span>
              </p>
              {photo && <a href={photo} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1.5 text-sm text-mute hover:text-ivory">Open original <ArrowUpRight /></a>}
            </div>
          </Panel>

          <Panel aria-labelledby="h-docs" className="max-lg:order-3">
            <PanelHeader id="h-docs" title="Verification photos" description="Private. Links expire after 10 minutes; reload the page for fresh ones." />
            {DOCUMENTS.some((d) => a[d.column]) ? (
              <ul className="grid grid-cols-2 gap-3 p-5 sm:grid-cols-3 sm:p-6">
                {DOCUMENTS.map((d) => {
                  const src = a[d.column] ? photos.get(a[d.column] as string) ?? null : null;
                  return (
                    <li key={d.key}>
                      <figure className="overflow-hidden rounded-[var(--radius-ctl)] border border-line">
                        {src ? (
                          <a href={src} target="_blank" rel="noopener noreferrer" className="block">
                            <PrivatePhoto src={src} alt={`${d.label}, ${a.full_name}`} compact className="aspect-[3/2] w-full bg-ink-3" />
                          </a>
                        ) : (
                          <span className="flex aspect-[3/2] items-center justify-center bg-ink-3 text-xs text-faint">Not provided</span>
                        )}
                        <figcaption className="flex items-center justify-between gap-2 px-3 py-2 text-xs text-mute">
                          {d.label}
                          {src && <ArrowUpRight />}
                        </figcaption>
                      </figure>
                    </li>
                  );
                })}
              </ul>
            ) : (
              <p className="px-5 py-5 text-sm text-mute sm:px-6">This application was sent before verification photos were required.</p>
            )}
          </Panel>

          <div className="grid gap-6 max-lg:order-3 2xl:grid-cols-2 2xl:items-start">
            <Panel aria-labelledby="h-applicant"><PanelHeader id="h-applicant" title="Applicant" /><DefinitionRows rows={applicant} /></Panel>
            <Panel aria-labelledby="h-vehicle"><PanelHeader id="h-vehicle" title="Vehicle" /><DefinitionRows rows={vehicle} /></Panel>
          </div>
          <Panel aria-labelledby="h-record" className="max-lg:order-4"><PanelHeader id="h-record" title="Record" /><DefinitionRows rows={record} /></Panel>
        </div>

        <div className="max-lg:contents lg:sticky lg:top-8 lg:space-y-6">
          <Panel aria-labelledby="h-decision" className="max-lg:order-2">
            <PanelHeader id="h-decision" title="Decision"
              description={open ? "Decide when you're ready. The applicant is emailed if email is configured." : "This application has been decided. You can still change the outcome."} />
            <div className="grid gap-2 p-5 sm:p-6">
              <DecisionButtons id={a.id} name={a.full_name} status={a.status} withInfo fullWidth />
            </div>
            {a.decision_note && (
              <p className="border-t border-line px-5 py-4 text-sm text-mute sm:px-6"><span className="text-ivory">Decision note:</span> {a.decision_note}</p>
            )}
          </Panel>

          <section aria-labelledby="notes" className="max-lg:order-5 rounded-[var(--radius-panel)] border border-dashed border-line-strong bg-ink p-5 sm:p-6">
            <h2 id="notes" className="flex items-center gap-2 text-body font-semibold"><LockIcon className="text-mute" /> Private notes</h2>
            <p className="mt-1 text-small text-mute">Only visible to administrators. Never shared with the applicant.</p>
            <ActionForm action={saveApplicationNotes} submitLabel="Save notes" className="mt-4">
              <input type="hidden" name="id" value={a.id} />
              <label htmlFor="admin_notes" className="sr-only">Private notes</label>
              <Textarea id="admin_notes" name="admin_notes" rows={5} maxLength={4000} defaultValue={a.admin_notes ?? ""} placeholder="First impressions, follow-ups, who introduced them…" />
            </ActionForm>
          </section>

          <Panel aria-labelledby="h-history" className="max-lg:order-6">
            <PanelHeader id="h-history" title="History" />
            <ol className="relative space-y-4 px-5 py-5 text-sm sm:px-6">
              <span aria-hidden="true" className="absolute bottom-7 left-[1.6rem] top-7 w-px bg-line sm:left-[1.85rem]" />
              {[...(history ?? []).map((h) => ({ label: h.action.replace(/^(application|email)\./, (m: string) => (m === "email." ? "Email: " : "")).replace(/_/g, " "), at: h.created_at })), { label: "Submitted", at: a.submitted_at }].map((h, i) => (
                <li key={i} className="relative flex gap-3">
                  <span aria-hidden="true" className={`mt-1.5 size-2 shrink-0 rounded-full ${i === 0 ? "bg-ivory" : "border border-line-strong bg-ink-2"}`} />
                  <span className="min-w-0">
                    <span className="block capitalize text-ivory">{h.label}</span>
                    <span className="mt-0.5 block text-small text-mute">{formatDateTime(h.at)}</span>
                  </span>
                </li>
              ))}
            </ol>
          </Panel>
        </div>
      </div>

      <section aria-labelledby="h-data" className="flex flex-col gap-4 rounded-[var(--radius-panel)] border border-danger/20 px-5 py-5 sm:flex-row sm:items-center sm:justify-between sm:px-6">
        <div>
          <h2 id="h-data" className="text-body font-semibold">Delete application</h2>
          <p className="mt-1 max-w-xl text-sm text-mute">Permanently delete this application and its photo, for example after a data deletion request. Member records are kept separately.</p>
        </div>
        <ConfirmAction action={deleteApplication} hidden={{ id: a.id }} trigger="Delete application" triggerVariant="danger"
          title="Delete permanently?" body="The application and its photo will be erased. This cannot be undone." confirmLabel="Delete" confirmVariant="danger" />
      </section>
    </div>
  );
}

function ReviewFlag({ children }: { children: React.ReactNode }) {
  return <span className="mt-1.5 flex w-fit rounded-full border border-gold/45 px-2 py-0.5 text-xs text-gold sm:ml-2 sm:mt-0 sm:inline-flex">{children}</span>;
}
