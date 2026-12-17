import Link from "next/link";
import { requireAdmin } from "@/lib/auth";
import { one, safeSearch, signedPhotoUrls } from "@/lib/admin-data";
import { formatDate } from "@/lib/format";
import { PageHeader } from "@/components/admin/PageHeader";
import { StatusBadge } from "@/components/admin/StatusBadge";
import { DecisionButtons } from "@/components/admin/DecisionButtons";
import { CarIcon, ChevronRight, InboxIcon, SearchIcon } from "@/components/ui/Icons";
import { controlClassSm } from "@/components/ui/Field";
import { EmptyState, Panel, Segmented, Thumb } from "@/components/admin/ui";

const STATUSES = ["pending", "info_requested", "approved", "rejected"] as const;
const PAGE_SIZE = 30;

export default async function ApplicationsPage({ searchParams }: PageProps<"/admin/applications">) {
  const sp = await searchParams;
  const status = STATUSES.find((s) => s === one(sp.status)) ?? null;
  const review = one(sp.review) === "1";
  const q = safeSearch(one(sp.q));
  const page = Math.max(1, Number(one(sp.page)) || 1);
  const { supabase } = await requireAdmin();

  const countFor = (s: string) =>
    supabase.from("applications").select("id", { count: "exact", head: true }).eq("status", s).then((r) => r.count ?? 0);
  let query = supabase
    .from("applications")
    .select("id, full_name, instagram, manufacturer, model, model_year, model_not_listed, other_vehicle, photo_path, submitted_at, status", { count: "exact" })
    .order("submitted_at", { ascending: false })
    .range((page - 1) * PAGE_SIZE, page * PAGE_SIZE - 1);
  if (status) query = query.eq("status", status);
  if (review) query = query.eq("model_not_listed", true);
  if (q) query = query.or(["full_name", "instagram", "manufacturer", "model"].map((c) => `${c}.ilike."*${q}*"`).join(","));

  const [pending, info, approved, rejected, list] = await Promise.all([
    countFor("pending"), countFor("info_requested"), countFor("approved"), countFor("rejected"), query,
  ]);
  const rows = list.data ?? [];
  const total = list.count ?? 0;
  const photos = await signedPhotoUrls(supabase, rows.map((r) => r.photo_path));

  const href = (patch: Record<string, string | null>) => {
    const p = new URLSearchParams();
    const merged: Record<string, string | null> = { status, review: review ? "1" : null, q: q || null, ...patch };
    for (const [k, v] of Object.entries(merged)) if (v) p.set(k, v);
    const s = p.toString();
    return s ? `/admin/applications?${s}` : "/admin/applications";
  };
  const tabs = [
    { key: null, label: "All", count: pending + info + approved + rejected },
    { key: "pending", label: "Pending", count: pending },
    { key: "info_requested", label: "Info requested", count: info },
    { key: "approved", label: "Approved", count: approved },
    { key: "rejected", label: "Rejected", count: rejected },
  ];

  const filtered = Boolean(q || status || review);
  const stats = [
    { key: "pending", label: "Pending", value: pending + info, hint: info ? `${info} awaiting information` : "Awaiting your review", testid: "count-pending" },
    { key: "approved", label: "Approved", value: approved, hint: "Added to Members", testid: "count-approved" },
    { key: "rejected", label: "Rejected", value: rejected, hint: "Kept on file", testid: "count-rejected" },
  ] as const;

  return (
    <div className="space-y-8">
      <PageHeader title="Applications" description="Review membership applications, decide, and keep private notes." />

      <div className="grid grid-cols-3 gap-2 sm:gap-3">
        {stats.map((c) => {
          const active = status === c.key;
          return (
            <Link key={c.key} href={href({ status: active ? null : c.key, page: null })} aria-current={active ? "page" : undefined}
              className={`group rounded-[var(--radius-panel)] border p-3.5 transition-colors duration-150 sm:p-5 ${active ? "border-ivory/40 bg-ink-3" : "border-line bg-ink-2 hover:border-line-strong hover:bg-ink-3"}`}>
              <dl>
              <dt className="flex items-center justify-between gap-2 text-small font-medium text-mute">
                <span className="flex items-center gap-2"><StatusBadgeDot status={c.key} />{c.label}</span>
                <ChevronRight className="hidden size-4 text-faint transition-transform duration-150 group-hover:translate-x-0.5 group-hover:text-ivory sm:block" />
              </dt>
              <dd className="title mt-3 text-[1.875rem] tabular-nums leading-none sm:mt-4 sm:text-[2.5rem]" data-testid={c.testid}>{c.value}</dd>
              <dd className="mt-2 hidden text-small text-mute sm:block">{c.hint}</dd>
              </dl>
            </Link>
          );
        })}
      </div>

      <div className="flex flex-col gap-3 xl:flex-row xl:items-center xl:justify-between">
        <Segmented label="Filter by status" items={tabs.map((t) => ({ href: href({ status: t.key, page: null }), label: t.label, count: t.count, active: status === t.key }))} />
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
          <Segmented label="Filter by catalogue" items={[{ k: null, l: "All vehicles" }, { k: "1", l: "Needs vehicle review" }].map((o) => ({ href: href({ review: o.k, page: null }), label: o.l, active: (review ? "1" : null) === o.k }))} />
          <form action="/admin/applications" method="get" role="search" className="relative sm:w-72">
            {status && <input type="hidden" name="status" value={status} />}
            {review && <input type="hidden" name="review" value="1" />}
            <label htmlFor="q" className="sr-only">Search applicants</label>
            <SearchIcon className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-faint" />
            <input id="q" name="q" type="search" defaultValue={q} placeholder="Search name, Instagram, vehicle" className={`${controlClassSm} pl-9`} />
          </form>
        </div>
      </div>

      <Panel as="div" className="overflow-hidden">
        {list.error ? (
          <p role="alert" className="px-6 py-10 text-danger">Applications could not be loaded. Please refresh.</p>
        ) : rows.length === 0 ? (
          <EmptyState
            icon={filtered ? <SearchIcon className="size-[18px]" /> : <InboxIcon className="size-[18px]" />}
            title={filtered ? "No applications match these filters." : "No applications yet."}
            body={filtered ? <Link href="/admin/applications" className="underline underline-offset-4 hover:text-ivory">Clear filters</Link> : "New applications appear here as soon as they are submitted from the website."}
          />
        ) : (
          <>
            {/* Desktop table */}
            <table className="hidden w-full text-left text-sm lg:table">
              <thead>
                <tr className="border-b border-line text-small font-medium text-mute">
                  <th scope="col" className="py-3.5 pl-6 pr-4 font-medium">Applicant</th>
                  <th scope="col" className="py-3 pr-4 font-medium">Vehicle</th>
                  <th scope="col" className="py-3 pr-4 font-medium">Submitted</th>
                  <th scope="col" className="py-3 pr-4 font-medium">Status</th>
                  <th scope="col" className="py-3.5 pr-6 text-right font-medium"><span className="sr-only">Actions</span></th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {rows.map((r) => (
                  <tr key={r.id} className="group align-middle transition-colors duration-150 hover:bg-ink-3">
                    <td className="py-4 pl-6 pr-4">
                      <Link href={`/admin/applications/${r.id}`} className="flex items-center gap-4">
                        <Thumb src={photos.get(r.photo_path) ?? null} className="h-14 w-[5.25rem]" />
                        <span className="min-w-0">
                          <span className="block truncate text-body font-medium text-ivory group-hover:underline group-hover:decoration-line-strong group-hover:underline-offset-4">{r.full_name}</span>
                          <span className="mt-0.5 block truncate text-sm text-mute">@{r.instagram}</span>
                        </span>
                      </Link>
                    </td>
                    <td className="py-4 pr-4">
                      <span className="flex items-center gap-2 text-ivory">
                        <CarIcon className="size-4 text-faint" />
                        {r.manufacturer} {r.model}
                      </span>
                      <span className="mt-0.5 block pl-6 text-sm text-mute">{r.model_year}{r.other_vehicle ? <> · <span className="text-gold">Other / classic</span></> : r.model_not_listed && <> · <span className="text-gold">Not in catalogue</span></>}</span>
                    </td>
                    <td className="whitespace-nowrap py-4 pr-4 tabular-nums text-ivory-dim">{formatDate(r.submitted_at)}</td>
                    <td className="py-4 pr-4"><StatusBadge status={r.status} /></td>
                    <td className="py-4 pr-6">
                      <div className="flex justify-end gap-2">
                        <DecisionButtons id={r.id} name={r.full_name} status={r.status} compact />
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>

            {/* Mobile and tablet list */}
            <ul className="divide-y divide-line lg:hidden">
              {rows.map((r) => (
                <li key={r.id}>
                  <Link href={`/admin/applications/${r.id}`} className="flex gap-4 p-4 transition-colors active:bg-ink-3">
                    <Thumb src={photos.get(r.photo_path) ?? null} className="h-16 w-20 sm:h-20 sm:w-28" />
                    <span className="min-w-0 flex-1">
                      <span className="block truncate font-medium">{r.full_name}</span>
                      <span className="mt-0.5 block truncate text-sm text-mute">@{r.instagram}</span>
                      <span className="mt-1.5 block truncate text-sm text-ivory-dim">{r.model_year} {r.manufacturer} {r.model}</span>
                      <span className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1">
                        <StatusBadge status={r.status} />
                        <span className="text-small text-mute">{formatDate(r.submitted_at)}{r.other_vehicle ? " · Other / classic" : r.model_not_listed && " · Not in catalogue"}</span>
                      </span>
                    </span>
                  </Link>
                  {(r.status === "pending" || r.status === "info_requested") && (
                    <div className="grid grid-cols-2 gap-2 px-4 pb-4">
                      <DecisionButtons id={r.id} name={r.full_name} status={r.status} compact fullWidth />
                    </div>
                  )}
                </li>
              ))}
            </ul>

            <div className="flex items-center justify-between gap-4 border-t border-line px-5 py-3 text-small text-mute">
              <span>
                {total > PAGE_SIZE ? <>Page {page} of {Math.ceil(total / PAGE_SIZE)} · </> : null}
                {total} application{total === 1 ? "" : "s"}
              </span>
              {total > PAGE_SIZE && (
                <nav aria-label="Pagination" className="flex gap-2">
                  {page > 1 && <Link className="rounded-[var(--radius-ctl)] border border-line px-3 py-1.5 hover:border-line-strong hover:text-ivory" href={href({ page: String(page - 1) })}>Previous</Link>}
                  {page * PAGE_SIZE < total && <Link className="rounded-[var(--radius-ctl)] border border-line px-3 py-1.5 hover:border-line-strong hover:text-ivory" href={href({ page: String(page + 1) })}>Next</Link>}
                </nav>
              )}
            </div>
          </>
        )}
      </Panel>
    </div>
  );
}

function StatusBadgeDot({ status }: { status: "pending" | "approved" | "rejected" }) {
  const cls = status === "approved" ? "bg-ivory" : status === "pending" ? "border border-ivory" : "border border-faint bg-transparent";
  return <span aria-hidden="true" className={`size-2 rounded-full ${cls}`} />;
}
