import Link from "next/link";
import { requireAdmin } from "@/lib/auth";
import { one, safeSearch } from "@/lib/admin-data";
import { formatDate, whatsappUrl } from "@/lib/format";
import { PageHeader } from "@/components/admin/PageHeader";
import { StatusBadge } from "@/components/admin/StatusBadge";
import { buttonClass } from "@/components/ui/Button";
import { controlClass } from "@/components/ui/Field";
import { SearchIcon } from "@/components/ui/Icons";

export default async function MembersPage({ searchParams }: PageProps<"/admin/members">) {
  const sp = await searchParams;
  const q = safeSearch(one(sp.q));
  const status = ["active", "inactive"].includes(one(sp.status) ?? "") ? one(sp.status)! : null;
  const type = ["car", "motorcycle"].includes(one(sp.type) ?? "") ? one(sp.type)! : null;
  const { supabase } = await requireAdmin();

  let query = supabase.from("members")
    .select("id, full_name, instagram, email, whatsapp, vehicle_type, manufacturer, model, model_year, joined_at, status")
    .order("joined_at", { ascending: false }).limit(500);
  if (status) query = query.eq("status", status);
  if (type) query = query.eq("vehicle_type", type);
  if (q) query = query.or(["full_name", "instagram", "email", "manufacturer", "model"].map((c) => `${c}.ilike."*${q}*"`).join(","));
  const { data: rows, error } = await query;

  const exportHref = `/admin/members/export${status || type || q ? "?" + new URLSearchParams(Object.entries({ status, type, q }).filter(([, v]) => v) as [string, string][]).toString() : ""}`;

  return (
    <div className="space-y-10">
      <PageHeader title="Members" description="Approved members. Not visible to the public."
        actions={<a href={exportHref} className={buttonClass("secondary", "md")} download>Export CSV</a>} />

      <form method="get" className="grid gap-3 sm:grid-cols-[1fr_auto_auto_auto]" role="search">
        <div className="relative">
          <label htmlFor="mq" className="sr-only">Search members</label>
          <SearchIcon className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-mute" />
          <input id="mq" name="q" defaultValue={q} placeholder="Search name, Instagram, email, vehicle" className={`${controlClass} pl-11`} />
        </div>
        <label className="sr-only" htmlFor="mstatus">Status</label>
        <select id="mstatus" name="status" defaultValue={status ?? ""} className={`${controlClass} select-chevron appearance-none pr-10`}>
          <option value="">All statuses</option><option value="active">Active</option><option value="inactive">Inactive</option>
        </select>
        <label className="sr-only" htmlFor="mtype">Vehicle type</label>
        <select id="mtype" name="type" defaultValue={type ?? ""} className={`${controlClass} select-chevron appearance-none pr-10`}>
          <option value="">All vehicles</option><option value="car">Cars</option><option value="motorcycle">Motorcycles</option>
        </select>
        <button className={buttonClass("primary", "md")}>Filter</button>
      </form>

      {error ? <p role="alert" className="text-danger">Members could not be loaded.</p> : !rows?.length ? (
        <div className="border border-dashed border-line px-6 py-16 text-center">
          <p>{q || status || type ? "No members match these filters." : "No members yet."}</p>
          <p className="mt-2 text-sm text-mute">Approved applicants appear here automatically.</p>
        </div>
      ) : (
        <>
          <p className="text-sm text-mute">{rows.length} member{rows.length === 1 ? "" : "s"}</p>
          <table className="hidden w-full text-left text-sm lg:table">
            <thead><tr className="border-b border-line text-[0.6875rem] uppercase tracking-[0.16em] text-mute">
              <th scope="col" className="py-3 pr-4 font-medium">Name</th><th scope="col" className="py-3 pr-4 font-medium">Contact</th>
              <th scope="col" className="py-3 pr-4 font-medium">Vehicle</th><th scope="col" className="py-3 pr-4 font-medium">Joined</th>
              <th scope="col" className="py-3 font-medium">Status</th></tr></thead>
            <tbody>
              {rows.map((m) => (
                <tr key={m.id} className="border-b border-line hover:bg-ink-2">
                  <td className="py-4 pr-4"><Link href={`/admin/members/${m.id}`} className="font-medium hover:underline">{m.full_name}</Link><span className="block text-mute">@{m.instagram}</span></td>
                  <td className="py-4 pr-4"><a href={`mailto:${m.email}`} className="block hover:underline">{m.email}</a><a href={whatsappUrl(m.whatsapp)} target="_blank" rel="noopener noreferrer" className="block text-mute tabular-nums hover:text-ivory">{m.whatsapp}</a></td>
                  <td className="py-4 pr-4">{m.manufacturer} {m.model}<span className="block text-mute">{m.model_year}</span></td>
                  <td className="py-4 pr-4 tabular-nums">{formatDate(m.joined_at)}</td>
                  <td className="py-4"><StatusBadge status={m.status} /></td>
                </tr>
              ))}
            </tbody>
          </table>
          <ul className="space-y-3 lg:hidden">
            {rows.map((m) => (
              <li key={m.id}><Link href={`/admin/members/${m.id}`} className="block border border-line bg-ink-2 p-4">
                <span className="flex items-start justify-between gap-2"><span className="font-medium">{m.full_name}</span><StatusBadge status={m.status} /></span>
                <span className="mt-1 block text-sm text-mute">@{m.instagram}</span>
                <span className="mt-2 block text-sm">{m.model_year} {m.manufacturer} {m.model}</span>
                <span className="mt-1 block text-xs text-mute">Joined {formatDate(m.joined_at)}</span>
              </Link></li>
            ))}
          </ul>
        </>
      )}
    </div>
  );
}
