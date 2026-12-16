import Link from "next/link";
import { requireAdmin } from "@/lib/auth";
import { one, safeSearch } from "@/lib/admin-data";
import { PageHeader } from "@/components/admin/PageHeader";
import { StatusBadge } from "@/components/admin/StatusBadge";
import { PartnerForm } from "@/components/admin/PartnerForm";
import { SidePanel } from "@/components/admin/SidePanel";
import { EmptyState, Panel, Segmented } from "@/components/admin/ui";
import { controlClassSm } from "@/components/ui/Field";
import { ChevronRight, HandshakeIcon, PlusIcon, SearchIcon } from "@/components/ui/Icons";

const STATUSES = ["potential", "contacted", "active", "inactive"];
const LABEL: Record<string, string> = { potential: "Potential", contacted: "Contacted", active: "Active", inactive: "Inactive" };

export default async function PartnersPage({ searchParams }: PageProps<"/admin/partners">) {
  const sp = await searchParams;
  const status = STATUSES.includes(one(sp.status) ?? "") ? one(sp.status)! : null;
  const q = safeSearch(one(sp.q));
  const { supabase } = await requireAdmin();
  let query = supabase.from("partners").select("id, business_name, contact_person, category, status, email, phone, instagram").order("updated_at", { ascending: false });
  if (status) query = query.eq("status", status);
  if (q) query = query.or(["business_name", "contact_person", "category", "email"].map((c) => `${c}.ilike."*${q}*"`).join(","));
  const [{ data: partners, error }, { data: all }] = await Promise.all([query, supabase.from("partners").select("status")]);
  const counts = Object.fromEntries(STATUSES.map((s) => [s, (all ?? []).filter((p) => p.status === s).length]));
  const href = (s: string | null) => {
    const p = new URLSearchParams(Object.entries({ status: s, q: q || null }).filter(([, v]) => v) as [string, string][]).toString();
    return `/admin/partners${p ? `?${p}` : ""}`;
  };

  const addPanel = (
    <SidePanel trigger="Add partner" triggerIcon={<PlusIcon />} title="Add partner" description="A garage, club or business you work with or plan to approach.">
      <PartnerForm />
    </SidePanel>
  );

  return (
    <div className="space-y-8">
      <PageHeader title="Partners" description="Garages, clubs and businesses you work with or plan to approach." actions={addPanel} />
      {sp.created && <p role="status" className="text-sm text-ivory-dim">Partner added.</p>}

      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <Segmented label="Filter by status" items={[{ k: null, l: "All", c: all?.length ?? 0 }, ...STATUSES.map((s) => ({ k: s, l: LABEL[s], c: counts[s] }))].map((o) => ({ href: href(o.k), label: o.l, count: o.c, active: status === o.k }))} />
        <form method="get" role="search" className="relative lg:w-72">
          {status && <input type="hidden" name="status" value={status} />}
          <label htmlFor="pq" className="sr-only">Search partners</label>
          <SearchIcon className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-faint" />
          <input id="pq" name="q" type="search" defaultValue={q} placeholder="Search name, contact, category" className={`${controlClassSm} pl-9`} />
        </form>
      </div>

      <Panel as="div" className="overflow-hidden">
        {error ? (
          <p role="alert" className="px-6 py-10 text-danger">Partners could not be loaded.</p>
        ) : !partners?.length ? (
          <EmptyState
            icon={<HandshakeIcon className="size-[18px]" />}
            title={status || q ? "No partners match these filters." : "No partners yet."}
            body={status || q ? <Link href="/admin/partners" className="underline underline-offset-4 hover:text-ivory">Clear filters</Link> : "Keep track of garages, detailers, venues and media you work with. Use Add partner to create the first."}
          />
        ) : (
          <ul className="divide-y divide-line">
            {partners.map((p) => (
              <li key={p.id}>
                <Link href={`/admin/partners/${p.id}`} className="group grid grid-cols-[2.5rem_1fr_auto] items-center gap-4 px-4 py-3.5 transition-colors duration-150 hover:bg-ink-3 sm:px-5 md:grid-cols-[2.5rem_minmax(0,1.3fr)_minmax(0,1fr)_8rem_1rem]">
                  <span aria-hidden="true" className="title flex size-10 items-center justify-center rounded-[var(--radius-ctl)] border border-line bg-ink-3 text-sm text-ivory-dim">
                    {p.business_name.trim().charAt(0).toUpperCase()}
                  </span>
                  <span className="min-w-0">
                    <span className="block truncate text-body font-medium">{p.business_name}</span>
                    <span className="block truncate text-small text-mute">{p.category || "Uncategorised"}</span>
                  </span>
                  <span className="hidden min-w-0 text-sm md:block">
                    <span className="block truncate text-ivory-dim">{p.contact_person || <span className="text-faint">No contact yet</span>}</span>
                    <span className="block truncate text-small text-mute">{p.email ?? p.phone ?? (p.instagram ? `@${p.instagram.replace(/^@/, "")}` : "")}</span>
                  </span>
                  <span className="justify-self-end md:justify-self-start"><StatusBadge status={p.status} /></span>
                  <ChevronRight className="hidden size-4 text-faint transition-colors group-hover:text-ivory md:block" />
                </Link>
              </li>
            ))}
          </ul>
        )}
      </Panel>
    </div>
  );
}
