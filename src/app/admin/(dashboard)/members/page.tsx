import Link from "next/link";
import { requireAdmin } from "@/lib/auth";
import { one, safeSearch, signedPhotoUrls } from "@/lib/admin-data";
import { formatDate, whatsappUrl } from "@/lib/format";
import { PageHeader } from "@/components/admin/PageHeader";
import { StatusBadge } from "@/components/admin/StatusBadge";
import { EmptyState, Panel, Segmented, Thumb } from "@/components/admin/ui";
import { buttonClass } from "@/components/ui/Button";
import { controlClassSm } from "@/components/ui/Field";
import { BikeIcon, CarIcon, DownloadIcon, SearchIcon, UsersIcon } from "@/components/ui/Icons";

export default async function MembersPage({ searchParams }: PageProps<"/admin/members">) {
  const sp = await searchParams;
  const q = safeSearch(one(sp.q));
  const status = ["active", "inactive"].includes(one(sp.status) ?? "") ? one(sp.status)! : null;
  const type = ["car", "motorcycle"].includes(one(sp.type) ?? "") ? one(sp.type)! : null;
  const { supabase } = await requireAdmin();

  let query = supabase.from("members")
    .select("id, full_name, instagram, email, whatsapp, vehicle_type, manufacturer, model, model_year, joined_at, status, application_id")
    .order("joined_at", { ascending: false }).limit(500);
  if (status) query = query.eq("status", status);
  if (type) query = query.eq("vehicle_type", type);
  if (q) query = query.or(["full_name", "instagram", "email", "manufacturer", "model"].map((c) => `${c}.ilike."*${q}*"`).join(","));
  const [{ data: rows, error }, { count: totalCount }] = await Promise.all([
    query,
    supabase.from("members").select("id", { count: "exact", head: true }),
  ]);

  // Vehicle thumbnails come from the member's original application photo (private, signed, short-lived).
  const appIds = (rows ?? []).map((m) => m.application_id).filter(Boolean) as string[];
  const { data: apps } = appIds.length
    ? await supabase.from("applications").select("id, photo_path").in("id", appIds)
    : { data: [] as { id: string; photo_path: string }[] };
  const pathByApp = new Map((apps ?? []).map((a) => [a.id, a.photo_path]));
  const photos = await signedPhotoUrls(supabase, [...pathByApp.values()]);
  const thumb = (appId: string | null) => (appId && pathByApp.get(appId) ? photos.get(pathByApp.get(appId)!) ?? null : null);

  const params = (patch: Record<string, string | null>) => {
    const merged = { status, type, q: q || null, ...patch };
    const p = new URLSearchParams(Object.entries(merged).filter(([, v]) => v) as [string, string][]);
    const s = p.toString();
    return s ? `?${s}` : "";
  };
  const filtered = Boolean(q || status || type);
  const total = totalCount ?? 0;

  return (
    <div className="space-y-8">
      <PageHeader
        title={<span className="flex items-baseline gap-3">Members <span className="text-[1.125rem] font-normal tabular-nums text-faint">{total}</span></span>}
        description="Approved members of the club. Never shown on the public website."
        actions={
          <a href={`/admin/members/export${params({})}`} className={buttonClass("secondary", "md")} download>
            <DownloadIcon /> Export CSV
          </a>
        }
      />

      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
          <Segmented label="Filter by status" items={[{ k: null, l: "All" }, { k: "active", l: "Active" }, { k: "inactive", l: "Inactive" }].map((o) => ({ href: `/admin/members${params({ status: o.k })}`, label: o.l, active: status === o.k }))} />
          <Segmented label="Filter by vehicle type" items={[{ k: null, l: "All vehicles" }, { k: "car", l: "Cars" }, { k: "motorcycle", l: "Motorcycles" }].map((o) => ({ href: `/admin/members${params({ type: o.k })}`, label: o.l, active: type === o.k }))} />
        </div>
        <form method="get" role="search" className="relative lg:w-72">
          {status && <input type="hidden" name="status" value={status} />}
          {type && <input type="hidden" name="type" value={type} />}
          <label htmlFor="mq" className="sr-only">Search members</label>
          <SearchIcon className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-faint" />
          <input id="mq" name="q" type="search" defaultValue={q} placeholder="Search name, Instagram, email, vehicle" className={`${controlClassSm} pl-9`} />
        </form>
      </div>

      <Panel as="div" className="overflow-hidden">
        {error ? (
          <p role="alert" className="px-6 py-10 text-danger">Members could not be loaded.</p>
        ) : !rows?.length ? (
          <EmptyState
            icon={filtered ? <SearchIcon className="size-[18px]" /> : <UsersIcon className="size-[18px]" />}
            title={filtered ? "No members match these filters." : "No members yet."}
            body={filtered ? <Link href="/admin/members" className="underline underline-offset-4 hover:text-ivory">Clear filters</Link> : "Applicants you approve are added here automatically."}
            action={filtered ? undefined : <Link href="/admin?status=pending" className={buttonClass("secondary", "sm")}>Review pending applications</Link>}
          />
        ) : (
          <>
            <table className="hidden w-full text-left text-sm lg:table">
              <thead>
                <tr className="border-b border-line text-xs text-faint">
                  <th scope="col" className="py-3 pl-5 pr-4 font-medium">Member</th>
                  <th scope="col" className="py-3 pr-4 font-medium">Contact</th>
                  <th scope="col" className="py-3 pr-4 font-medium">Vehicle</th>
                  <th scope="col" className="py-3 pr-4 font-medium">Joined</th>
                  <th scope="col" className="py-3 pr-5 font-medium">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {rows.map((m) => (
                  <tr key={m.id} className="group transition-colors duration-150 hover:bg-ink-3">
                    <td className="py-3 pl-5 pr-4">
                      <Link href={`/admin/members/${m.id}`} className="flex items-center gap-4">
                        <Thumb src={thumb(m.application_id)} className="h-11 w-16" />
                        <span className="min-w-0">
                          <span className="block truncate text-body font-medium group-hover:underline group-hover:decoration-line-strong group-hover:underline-offset-4">{m.full_name}</span>
                          <span className="block truncate text-small text-mute">@{m.instagram}</span>
                        </span>
                      </Link>
                    </td>
                    <td className="py-3 pr-4">
                      <a href={`mailto:${m.email}`} className="block truncate hover:underline">{m.email}</a>
                      <a href={whatsappUrl(m.whatsapp)} target="_blank" rel="noopener noreferrer" className="block text-small tabular-nums text-mute hover:text-ivory">{m.whatsapp}</a>
                    </td>
                    <td className="py-3 pr-4">
                      <span className="flex items-center gap-2">{m.vehicle_type === "motorcycle" ? <BikeIcon className="size-4 text-faint" /> : <CarIcon className="size-4 text-faint" />}{m.manufacturer} {m.model}</span>
                      <span className="block pl-6 text-small text-mute">{m.model_year}</span>
                    </td>
                    <td className="whitespace-nowrap py-3 pr-4 tabular-nums text-ivory-dim">{formatDate(m.joined_at)}</td>
                    <td className="py-3 pr-5"><StatusBadge status={m.status} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
            <ul className="divide-y divide-line lg:hidden">
              {rows.map((m) => (
                <li key={m.id}>
                  <Link href={`/admin/members/${m.id}`} className="flex gap-4 p-4 active:bg-ink-3">
                    <Thumb src={thumb(m.application_id)} className="h-16 w-20" />
                    <span className="min-w-0 flex-1">
                      <span className="block truncate font-medium">{m.full_name}</span>
                      <span className="mt-0.5 block truncate text-sm text-mute">@{m.instagram}</span>
                      <span className="mt-1.5 block truncate text-sm text-ivory-dim">{m.model_year} {m.manufacturer} {m.model}</span>
                      <span className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1"><StatusBadge status={m.status} /><span className="text-xs text-faint">Joined {formatDate(m.joined_at)}</span></span>
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
            <p className="border-t border-line px-5 py-3 text-small text-mute">
              {filtered ? `${rows.length} of ${total} member${total === 1 ? "" : "s"}` : `${rows.length} member${rows.length === 1 ? "" : "s"}`}
            </p>
          </>
        )}
      </Panel>
    </div>
  );
}
