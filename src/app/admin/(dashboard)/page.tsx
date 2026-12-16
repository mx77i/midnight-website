import Link from "next/link";
import { requireAdmin } from "@/lib/auth";
import { one, safeSearch, signedPhotoUrls } from "@/lib/admin-data";
import { formatDate } from "@/lib/format";
import { PageHeader } from "@/components/admin/PageHeader";
import { StatusBadge } from "@/components/admin/StatusBadge";
import { PrivatePhoto } from "@/components/admin/PrivatePhoto";
import { DecisionButtons } from "@/components/admin/DecisionButtons";
import { SearchIcon } from "@/components/ui/Icons";
import { controlClass } from "@/components/ui/Field";

const STATUSES = ["pending", "info_requested", "approved", "rejected"] as const;
const PAGE_SIZE = 30;

export default async function ApplicationsPage({ searchParams }: PageProps<"/admin">) {
  const sp = await searchParams;
  const status = STATUSES.find((s) => s === one(sp.status)) ?? null;
  const type = ["car", "motorcycle"].includes(one(sp.type) ?? "") ? one(sp.type)! : null;
  const q = safeSearch(one(sp.q));
  const page = Math.max(1, Number(one(sp.page)) || 1);
  const { supabase } = await requireAdmin();

  const countFor = (s: string) =>
    supabase.from("applications").select("id", { count: "exact", head: true }).eq("status", s).then((r) => r.count ?? 0);
  let query = supabase
    .from("applications")
    .select("id, full_name, instagram, vehicle_type, manufacturer, model, model_year, model_not_listed, photo_path, submitted_at, status", { count: "exact" })
    .order("submitted_at", { ascending: false })
    .range((page - 1) * PAGE_SIZE, page * PAGE_SIZE - 1);
  if (status) query = query.eq("status", status);
  if (type) query = query.eq("vehicle_type", type);
  if (q) query = query.or(["full_name", "instagram", "manufacturer", "model"].map((c) => `${c}.ilike."*${q}*"`).join(","));

  const [pending, info, approved, rejected, list] = await Promise.all([
    countFor("pending"), countFor("info_requested"), countFor("approved"), countFor("rejected"), query,
  ]);
  const rows = list.data ?? [];
  const total = list.count ?? 0;
  const photos = await signedPhotoUrls(supabase, rows.map((r) => r.photo_path));

  const href = (patch: Record<string, string | null>) => {
    const p = new URLSearchParams();
    const merged = { status, type, q: q || null, ...patch };
    for (const [k, v] of Object.entries(merged)) if (v) p.set(k, v);
    const s = p.toString();
    return s ? `/admin?${s}` : "/admin";
  };
  const tabs = [
    { key: null, label: "All", count: pending + info + approved + rejected },
    { key: "pending", label: "Pending", count: pending },
    { key: "info_requested", label: "Info requested", count: info },
    { key: "approved", label: "Approved", count: approved },
    { key: "rejected", label: "Rejected", count: rejected },
  ];

  return (
    <div className="space-y-10">
      <PageHeader
        title="Applications"
        description="Review and manage membership applications."
        actions={
          <form action="/admin" method="get" role="search" className="relative w-full md:w-80">
            {status && <input type="hidden" name="status" value={status} />}
            {type && <input type="hidden" name="type" value={type} />}
            <label htmlFor="q" className="sr-only">Search applicants</label>
            <SearchIcon className="pointer-events-none absolute left-4 top-1/2 size-4 -translate-y-1/2 text-mute" />
            <input id="q" name="q" defaultValue={q} placeholder="Search name, Instagram, vehicle" className={`${controlClass} pl-11`} />
          </form>
        }
      />

      <dl className="grid grid-cols-3 gap-3 sm:gap-4">
        {[
          { label: "Pending", value: pending + info, hint: info ? `${info} awaiting info` : null },
          { label: "Approved", value: approved },
          { label: "Rejected", value: rejected },
        ].map((c) => (
          <div key={c.label} className="border border-line bg-ink-2 p-4 sm:p-6">
            <dt className="eyebrow">{c.label}</dt>
            <dd className="mt-3 text-3xl font-light tabular-nums sm:text-4xl" data-testid={`count-${c.label.toLowerCase()}`}>{c.value}</dd>
            {c.hint && <dd className="mt-1 hidden text-xs text-mute sm:block">{c.hint}</dd>}
          </div>
        ))}
      </dl>

      <div className="flex flex-col gap-4 border-b border-line pb-4 lg:flex-row lg:items-center lg:justify-between">
        <nav aria-label="Filter by status" className="-mx-4 overflow-x-auto px-4 sm:mx-0 sm:px-0">
          <ul className="flex gap-2">
            {tabs.map((t) => {
              const active = status === t.key;
              return (
                <li key={t.label}>
                  <Link href={href({ status: t.key, page: null })} aria-current={active ? "page" : undefined}
                    className={`inline-flex h-10 items-center whitespace-nowrap px-4 text-[0.6875rem] font-medium uppercase tracking-[0.16em] transition-colors ${active ? "bg-ivory text-ink" : "text-ivory/75 hover:text-ivory"}`}>
                    {t.label} <span className="ml-1.5 tabular-nums opacity-70">({t.count})</span>
                  </Link>
                </li>
              );
            })}
          </ul>
        </nav>
        <nav aria-label="Filter by vehicle type" className="flex gap-2 text-[0.6875rem] uppercase tracking-[0.16em]">
          {[{ k: null, l: "All vehicles" }, { k: "car", l: "Cars" }, { k: "motorcycle", l: "Motorcycles" }].map((o) => (
            <Link key={o.l} href={href({ type: o.k, page: null })} aria-current={type === o.k ? "page" : undefined}
              className={`inline-flex h-9 items-center border px-3 ${type === o.k ? "border-ivory text-ivory" : "border-line text-mute hover:text-ivory"}`}>{o.l}</Link>
          ))}
        </nav>
      </div>

      {list.error ? (
        <p role="alert" className="text-danger">Applications could not be loaded. Please refresh.</p>
      ) : rows.length === 0 ? (
        <div className="border border-dashed border-line px-6 py-16 text-center">
          <p className="text-ivory">{q || status || type ? "No applications match these filters." : "No applications yet."}</p>
          <p className="mt-2 text-sm text-mute">{q || status || type ? <Link href="/admin" className="underline underline-offset-4">Clear filters</Link> : "New applications will appear here as soon as they are submitted."}</p>
        </div>
      ) : (
        <>
          {/* Desktop table */}
          <table className="hidden w-full text-left text-sm lg:table">
            <thead>
              <tr className="border-b border-line text-[0.6875rem] uppercase tracking-[0.16em] text-mute">
                <th scope="col" className="py-3 pr-4 font-medium">Applicant</th>
                <th scope="col" className="py-3 pr-4 font-medium">Vehicle</th>
                <th scope="col" className="py-3 pr-4 font-medium">Submitted</th>
                <th scope="col" className="py-3 pr-4 font-medium">Status</th>
                <th scope="col" className="py-3 text-right font-medium">Actions</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.id} className="border-b border-line align-middle transition-colors hover:bg-ink-2">
                  <td className="py-4 pr-4">
                    <Link href={`/admin/applications/${r.id}`} className="flex items-center gap-4">
                      <PrivatePhoto src={photos.get(r.photo_path) ?? null} alt="" compact className="h-14 w-20 shrink-0" />
                      <span>
                        <span className="block font-medium text-ivory">{r.full_name}</span>
                        <span className="block text-mute">@{r.instagram}</span>
                      </span>
                    </Link>
                  </td>
                  <td className="py-4 pr-4">
                    <span className="block">{r.manufacturer} {r.model}</span>
                    <span className="block text-mute">{r.model_year}{r.model_not_listed && <> · <span className="text-ivory/80">Not listed</span></>}</span>
                  </td>
                  <td className="py-4 pr-4 tabular-nums text-ivory/85">{formatDate(r.submitted_at)}</td>
                  <td className="py-4 pr-4"><StatusBadge status={r.status} /></td>
                  <td className="py-4">
                    <div className="flex justify-end gap-2">
                      <DecisionButtons id={r.id} name={r.full_name} status={r.status} compact />
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>

          {/* Mobile cards */}
          <ul className="space-y-3 lg:hidden">
            {rows.map((r) => (
              <li key={r.id} className="border border-line bg-ink-2">
                <Link href={`/admin/applications/${r.id}`} className="flex gap-4 p-4">
                  <PrivatePhoto src={photos.get(r.photo_path) ?? null} alt="" compact className="h-20 w-24 shrink-0" />
                  <span className="min-w-0 flex-1">
                    <span className="flex items-start justify-between gap-2">
                      <span className="truncate font-medium">{r.full_name}</span>
                      <StatusBadge status={r.status} />
                    </span>
                    <span className="mt-0.5 block truncate text-sm text-mute">@{r.instagram}</span>
                    <span className="mt-2 block truncate text-sm">{r.model_year} {r.manufacturer} {r.model}</span>
                    <span className="mt-0.5 block text-xs text-mute">{formatDate(r.submitted_at)}{r.model_not_listed && " · Not listed"}</span>
                  </span>
                </Link>
                {(r.status === "pending" || r.status === "info_requested") && (
                  <div className="grid grid-cols-2 gap-2 border-t border-line p-3">
                    <DecisionButtons id={r.id} name={r.full_name} status={r.status} compact fullWidth />
                  </div>
                )}
              </li>
            ))}
          </ul>

          {total > PAGE_SIZE && (
            <nav aria-label="Pagination" className="flex items-center justify-between text-sm text-mute">
              <span>Page {page} of {Math.ceil(total / PAGE_SIZE)}</span>
              <span className="flex gap-4">
                {page > 1 && <Link className="hover:text-ivory" href={href({ page: String(page - 1) })}>Previous</Link>}
                {page * PAGE_SIZE < total && <Link className="hover:text-ivory" href={href({ page: String(page + 1) })}>Next</Link>}
              </span>
            </nav>
          )}
        </>
      )}
    </div>
  );
}
