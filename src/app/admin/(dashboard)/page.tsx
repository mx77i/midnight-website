import Link from "next/link";
import { redirect } from "next/navigation";
import type { ReactNode } from "react";
import { requireAdmin } from "@/lib/auth";
import { one, signedPhotoUrls } from "@/lib/admin-data";
import { formatDate, formatEventDate } from "@/lib/format";
import { categoryLabel } from "@/lib/events";
import { PageHeader } from "@/components/admin/PageHeader";
import { StatusBadge } from "@/components/admin/StatusBadge";
import { EmptyState, Panel, PanelHeader, Thumb } from "@/components/admin/ui";
import { ButtonLink } from "@/components/ui/Button";
import { PublishBadge } from "@/components/admin/PublishBadge";
import { CalendarIcon, ChevronRight, InboxIcon, PlusIcon } from "@/components/ui/Icons";

/** Overview: real counts from Supabase, the applications waiting for a decision and the next events. */
export default async function DashboardPage({ searchParams }: PageProps<"/admin">) {
  // Older links (emails, bookmarks) pointed the applications list at /admin?status=…
  const sp = await searchParams;
  if (["status", "q", "page", "type"].some((k) => one(sp[k]))) {
    const p = new URLSearchParams();
    for (const k of ["status", "q", "page"]) { const v = one(sp[k]); if (v) p.set(k, v); }
    redirect(`/admin/applications${p.size ? `?${p}` : ""}`);
  }

  const { supabase } = await requireAdmin();
  const count = (q: PromiseLike<{ count: number | null }>) => Promise.resolve(q).then((r) => r.count ?? 0);
  const nowIso = new Date().toISOString();

  const [pending, info, rejected, flagged, members, drafts, galleryCount, recent, upcoming] = await Promise.all([
    count(supabase.from("applications").select("id", { count: "exact", head: true }).eq("status", "pending")),
    count(supabase.from("applications").select("id", { count: "exact", head: true }).eq("status", "info_requested")),
    count(supabase.from("applications").select("id", { count: "exact", head: true }).eq("status", "rejected")),
    count(supabase.from("applications").select("id", { count: "exact", head: true }).in("status", ["pending", "info_requested"]).eq("model_not_listed", true)),
    count(supabase.from("members").select("id", { count: "exact", head: true }).eq("status", "active")),
    count(supabase.from("events").select("id", { count: "exact", head: true }).eq("published", false).eq("status", "upcoming")),
    count(supabase.from("gallery_images").select("id", { count: "exact", head: true })),
    supabase.from("applications")
      .select("id, full_name, instagram, manufacturer, model, model_year, model_not_listed, photo_path, submitted_at, status")
      .in("status", ["pending", "info_requested"]).order("submitted_at", { ascending: true }).limit(6),
    supabase.from("events")
      .select("id, title, starts_at, category, published, status")
      .eq("status", "upcoming").or(`starts_at.gte.${nowIso},starts_at.is.null`)
      .order("starts_at", { ascending: true, nullsFirst: false }).limit(4),
  ]);
  const queue = recent.data ?? [];
  const events = upcoming.data ?? [];
  const photos = await signedPhotoUrls(supabase, queue.map((r) => r.photo_path));
  const publishedUpcoming = events.filter((e) => e.published).length;

  return (
    <div className="space-y-8">
      <PageHeader title="Dashboard" description="What needs your attention, from live club data." />

      <div className="grid grid-cols-2 gap-2 sm:gap-3 lg:grid-cols-4">
        <Stat href="/admin/applications?status=pending" label="Pending applications" value={pending} hint={info ? `+ ${info} awaiting information` : "Awaiting your review"} accent testid="count-pending" />
        <Stat href="/admin/members" label="Active members" value={members} hint="Approved and active" testid="count-members" />
        <Stat href="/admin/applications?status=rejected" label="Rejected" value={rejected} hint="Kept on file" testid="count-rejected" />
        <Stat href="/admin/events" label="Upcoming events" value={publishedUpcoming} hint={drafts ? `${drafts} draft${drafts === 1 ? "" : "s"} not published` : "Published on the website"} testid="count-events" />
      </div>

      <div className="grid gap-6 xl:grid-cols-[minmax(0,3fr)_minmax(0,2fr)] xl:items-start">
        <Panel aria-labelledby="h-queue" className="overflow-hidden">
          <PanelHeader id="h-queue" title="Waiting for a decision"
            description={flagged ? (
              <>Oldest first. <Link href="/admin/applications?review=1" className="text-gold underline-offset-4 hover:underline">{flagged} {flagged === 1 ? "vehicle needs" : "vehicles need"} manual review</Link></>
            ) : "Oldest first."}
            action={<Link href="/admin/applications?status=pending" className="inline-flex items-center gap-1 text-sm text-mute hover:text-ivory">All applications <ChevronRight className="size-4" /></Link>} />
          {recent.error ? (
            <p role="alert" className="px-6 py-10 text-danger">Applications could not be loaded. Please refresh.</p>
          ) : queue.length === 0 ? (
            <EmptyState icon={<InboxIcon className="size-[18px]" />} title="You're up to date." body="New applications appear here as soon as they are submitted." />
          ) : (
            <ul className="divide-y divide-line">
              {queue.map((r) => (
                <li key={r.id}>
                  <Link href={`/admin/applications/${r.id}`} className="group flex items-center gap-4 px-5 py-3.5 transition-colors hover:bg-ink-3 sm:px-6">
                    <Thumb src={photos.get(r.photo_path) ?? null} className="h-12 w-[4.5rem]" />
                    <span className="min-w-0 flex-1">
                      <span className="block truncate font-medium text-ivory">{r.full_name}</span>
                      <span className="mt-0.5 block truncate text-sm text-mute">
                        {r.model_year} {r.manufacturer} {r.model}{r.model_not_listed && <span className="text-gold"> · needs vehicle review</span>}
                      </span>
                    </span>
                    <span className="hidden shrink-0 flex-col items-end gap-1 sm:flex">
                      <StatusBadge status={r.status} />
                      <span className="text-small tabular-nums text-faint">{formatDate(r.submitted_at)}</span>
                    </span>
                    <ChevronRight className="size-4 shrink-0 text-faint group-hover:text-ivory" />
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </Panel>

        <div className="space-y-6">
          <Panel aria-labelledby="h-events" className="overflow-hidden">
            <PanelHeader id="h-events" title="Next events"
              action={<ButtonLink href="/admin/events/new" variant="secondary" size="sm"><PlusIcon /> New event</ButtonLink>} />
            {events.length === 0 ? (
              <EmptyState icon={<CalendarIcon className="size-[18px]" />} title="Nothing scheduled." body="The website shows “The next drive is coming.” until you publish an event." />
            ) : (
              <ul className="divide-y divide-line">
                {events.map((e) => {
                  const when = e.starts_at ? formatEventDate(e.starts_at) : null;
                  return (
                    <li key={e.id}>
                      <Link href={`/admin/events/${e.id}`} className="flex items-center justify-between gap-4 px-5 py-3.5 hover:bg-ink-3 sm:px-6">
                        <span className="min-w-0">
                          <span className="block truncate font-medium">{e.title}</span>
                          <span className="mt-0.5 block text-sm text-mute">{when ? when.date : "Date to be announced"}{categoryLabel(e.category) ? ` · ${categoryLabel(e.category)}` : ""}</span>
                        </span>
                        <PublishBadge published={e.published} />
                      </Link>
                    </li>
                  );
                })}
              </ul>
            )}
          </Panel>

          <Panel aria-labelledby="h-site">
            <PanelHeader id="h-site" title="Website content" />
            <dl className="divide-y divide-line text-sm">
              <Row k="Gallery" v={galleryCount ? `${galleryCount} club photo${galleryCount === 1 ? "" : "s"}` : "Showing preview imagery"} href="/admin/gallery" />
              <Row k="Event drafts" v={drafts ? `${drafts} not published` : "None"} href="/admin/events" />
            </dl>
          </Panel>
        </div>
      </div>
    </div>
  );
}

function Stat({ href, label, value, hint, accent = false, testid }: { href: string; label: string; value: number; hint: string; accent?: boolean; testid?: string }) {
  return (
    <Link href={href} className="group rounded-[var(--radius-panel)] border border-line bg-ink-2 p-4 transition-colors duration-150 hover:border-line-strong hover:bg-ink-3 sm:p-5">
      <dl>
        <dt className="flex items-center justify-between gap-2 text-small font-medium text-mute">
          <span className="flex items-center gap-2">{accent && <span aria-hidden="true" className="size-1.5 rounded-full bg-gold" />}{label}</span>
          <ChevronRight className="hidden size-4 text-faint transition-transform duration-150 group-hover:translate-x-0.5 group-hover:text-ivory sm:block" />
        </dt>
        <dd className="title mt-3 text-[1.875rem] tabular-nums leading-none sm:mt-4 sm:text-[2.5rem]" data-testid={testid}>{value}</dd>
        <dd className="mt-2 text-small text-mute">{hint}</dd>
      </dl>
    </Link>
  );
}

function Row({ k, v, href }: { k: string; v: ReactNode; href: string }) {
  return (
    <div className="flex items-center justify-between gap-4 px-5 py-3.5 sm:px-6">
      <dt className="text-mute">{k}</dt>
      <dd><Link href={href} className="inline-flex items-center gap-1 text-ivory hover:underline hover:underline-offset-4">{v} <ChevronRight className="size-3.5 text-faint" /></Link></dd>
    </div>
  );
}
