import Link from "next/link";
import { notFound } from "next/navigation";
import { z } from "zod";
import { requireAdmin } from "@/lib/auth";
import { PartnerForm, type PartnerRow } from "@/components/admin/PartnerForm";
import { ConfirmAction } from "@/components/admin/ConfirmAction";
import { ArrowLeft } from "@/components/ui/Icons";
import { deletePartner } from "@/app/admin/actions";

export default async function PartnerDetail({ params }: PageProps<"/admin/partners/[id]">) {
  const { id } = await params;
  if (!z.uuid().safeParse(id).success) notFound();
  const { supabase } = await requireAdmin();
  const { data: p } = await supabase.from("partners").select("*").eq("id", id).maybeSingle<PartnerRow>();
  if (!p) notFound();
  return (
    <div className="space-y-10">
      <Link href="/admin/partners" className="inline-flex items-center gap-2 text-xs uppercase tracking-[0.18em] text-mute hover:text-ivory"><ArrowLeft /> Partners</Link>
      <h1 className="display text-2xl">{p.business_name}</h1>
      <div className="max-w-3xl"><PartnerForm partner={p} /></div>
      <section className="border-t border-line pt-10">
        <ConfirmAction action={deletePartner} hidden={{ id: p.id }} trigger="Delete partner" triggerVariant="danger"
          title="Delete this partner?" body="This removes the partner and notes." confirmLabel="Delete" confirmVariant="danger" />
      </section>
    </div>
  );
}
