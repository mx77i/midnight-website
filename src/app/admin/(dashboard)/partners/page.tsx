import Link from "next/link";
import { requireAdmin } from "@/lib/auth";
import { one } from "@/lib/admin-data";
import { PageHeader } from "@/components/admin/PageHeader";
import { StatusBadge } from "@/components/admin/StatusBadge";
import { PartnerForm } from "@/components/admin/PartnerForm";

const STATUSES = ["potential", "contacted", "active", "inactive"];

export default async function PartnersPage({ searchParams }: PageProps<"/admin/partners">) {
  const sp = await searchParams;
  const status = STATUSES.includes(one(sp.status) ?? "") ? one(sp.status)! : null;
  const { supabase } = await requireAdmin();
  let q = supabase.from("partners").select("id, business_name, contact_person, category, status, email, phone").order("updated_at", { ascending: false });
  if (status) q = q.eq("status", status);
  const { data: partners, error } = await q;
  return (
    <div className="space-y-10">
      <PageHeader title="Partners" description="Garages, clubs and businesses you work with or plan to approach." />
      <nav aria-label="Filter by status" className="flex flex-wrap gap-2">
        {[null, ...STATUSES].map((s) => (
          <Link key={s ?? "all"} href={s ? `/admin/partners?status=${s}` : "/admin/partners"} aria-current={status === s ? "page" : undefined}
            className={`inline-flex h-9 items-center px-3 text-[0.6875rem] uppercase tracking-[0.16em] ${status === s ? "bg-ivory text-ink" : "border border-line text-mute hover:text-ivory"}`}>{s ?? "All"}</Link>
        ))}
      </nav>
      {error ? <p role="alert" className="text-danger">Partners could not be loaded.</p> : !partners?.length ? (
        <p className="border border-dashed border-line px-6 py-12 text-center text-mute">{status ? "No partners with this status." : "No partners yet. Add your first below."}</p>
      ) : (
        <ul className="divide-y divide-line border-y border-line">
          {partners.map((p) => (
            <li key={p.id}>
              <Link href={`/admin/partners/${p.id}`} className="flex items-center justify-between gap-4 py-4 hover:bg-ink-2 sm:px-2">
                <span className="min-w-0">
                  <span className="block truncate font-medium">{p.business_name}</span>
                  <span className="block truncate text-sm text-mute">{[p.category, p.contact_person, p.email ?? p.phone].filter(Boolean).join(" · ") || "No details yet"}</span>
                </span>
                <StatusBadge status={p.status} />
              </Link>
            </li>
          ))}
        </ul>
      )}
      <section aria-labelledby="add-partner" className="border-t border-line pt-10">
        <h2 id="add-partner" className="eyebrow mb-6">Add partner</h2>
        <div className="max-w-3xl"><PartnerForm /></div>
      </section>
    </div>
  );
}
