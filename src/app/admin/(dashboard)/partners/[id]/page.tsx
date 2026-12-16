import { notFound } from "next/navigation";
import { z } from "zod";
import { requireAdmin } from "@/lib/auth";
import { PartnerForm, type PartnerRow } from "@/components/admin/PartnerForm";
import { ConfirmAction } from "@/components/admin/ConfirmAction";
import { PageHeader } from "@/components/admin/PageHeader";
import { BackLink, Panel } from "@/components/admin/ui";
import { StatusBadge } from "@/components/admin/StatusBadge";
import { deletePartner } from "@/app/admin/actions";

export default async function PartnerDetail({ params }: PageProps<"/admin/partners/[id]">) {
  const { id } = await params;
  if (!z.uuid().safeParse(id).success) notFound();
  const { supabase } = await requireAdmin();
  const { data: p } = await supabase.from("partners").select("*").eq("id", id).maybeSingle<PartnerRow>();
  if (!p) notFound();
  return (
    <div className="space-y-8">
      <PageHeader back={<BackLink href="/admin/partners">Partners</BackLink>} title={p.business_name}
        meta={<><StatusBadge status={p.status} />{p.category && <span className="text-sm text-mute">{p.category}</span>}</>} />
      <Panel className="max-w-3xl p-5 sm:p-7"><PartnerForm partner={p} /></Panel>
      <section className="flex max-w-3xl flex-col gap-4 rounded-[var(--radius-panel)] border border-danger/20 px-5 py-5 sm:flex-row sm:items-center sm:justify-between sm:px-6">
        <div>
          <h2 className="text-body font-semibold">Delete partner</h2>
          <p className="mt-1 text-sm text-mute">Removes the partner and your notes.</p>
        </div>
        <ConfirmAction action={deletePartner} hidden={{ id: p.id }} trigger="Delete partner" triggerVariant="danger"
          title="Delete this partner?" body="This removes the partner and notes." confirmLabel="Delete" confirmVariant="danger" />
      </section>
    </div>
  );
}
