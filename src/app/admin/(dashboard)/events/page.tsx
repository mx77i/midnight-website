import Link from "next/link";
import { requireAdmin } from "@/lib/auth";
import { formatEventDate } from "@/lib/format";
import { publicMediaUrl } from "@/lib/public-data";
import { PageHeader } from "@/components/admin/PageHeader";
import { StatusBadge } from "@/components/admin/StatusBadge";
import { PublishBadge } from "@/components/admin/PublishBadge";
import { categoryLabel } from "@/lib/events";
import { EmptyState, Panel } from "@/components/admin/ui";
import { ButtonLink } from "@/components/ui/Button";
import { CalendarIcon, ChevronRight, HomeIcon, LockIcon, PinIcon, PlusIcon } from "@/components/ui/Icons";

export default async function EventsPage() {
  const { supabase } = await requireAdmin();
  const { data: events, error } = await supabase.from("events")
    .select("id, title, starts_at, status, visibility, show_on_homepage, location_name, image_path, published, category")
    .order("starts_at", { ascending: false, nullsFirst: true });
  const newButton = <ButtonLink href="/admin/events/new"><PlusIcon /> New event</ButtonLink>;

  return (
    <div className="space-y-8">
      <PageHeader title="Events" description="Drives, meets and private events. Only published events appear on the website; drafts stay here." actions={newButton} />

      <Panel as="div" className="overflow-hidden">
        {error ? (
          <p role="alert" className="px-6 py-10 text-danger">Events could not be loaded.</p>
        ) : !events?.length ? (
          <EmptyState
            icon={<CalendarIcon className="size-[18px]" />}
            title="No events yet."
            body="Until you publish one, the website says “The next drive is coming.”"
            action={<ButtonLink href="/admin/events/new" variant="secondary" size="sm"><PlusIcon /> Create the first event</ButtonLink>}
          />
        ) : (
          <ul className="divide-y divide-line">
            {events.map((e) => {
              const when = e.starts_at ? formatEventDate(e.starts_at) : null;
              const [day, month] = when ? [when.date.split(" ")[0], when.date.split(" ")[1]?.slice(0, 3)] : [null, null];
              return (
                <li key={e.id}>
                  <Link href={`/admin/events/${e.id}`} className="group flex items-center gap-4 p-4 transition-colors duration-150 hover:bg-ink-3 sm:gap-5 sm:px-5">
                    <span className="relative hidden h-20 w-32 shrink-0 overflow-hidden rounded-[var(--radius-ctl)] bg-ink-3 sm:block">
                      {e.image_path ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img src={publicMediaUrl(e.image_path)} alt="" loading="lazy" className="size-full object-cover" />
                      ) : (
                        <span className="flex size-full items-center justify-center text-faint"><CalendarIcon /></span>
                      )}
                    </span>
                    <span className="flex w-12 shrink-0 flex-col items-center rounded-[var(--radius-ctl)] border border-line py-1.5 text-center sm:hidden">
                      <span className="title text-lg leading-none tabular-nums">{day ?? "—"}</span>
                      <span className="mt-1 text-[0.6875rem] uppercase text-mute">{month ?? "TBA"}</span>
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-body font-medium text-ivory">{e.title}</span>
                      <span className="mt-1 flex flex-wrap items-center gap-x-4 gap-y-1 text-small text-mute">
                        <span className="tabular-nums">{when ? `${when.weekday.slice(0, 3)}, ${when.date} · ${when.time}` : "Date to be announced"}</span>
                        <span className="inline-flex items-center gap-1.5">
                          {e.visibility === "members" ? <><LockIcon /> Members only</> : <><PinIcon /> {e.location_name || "Location to be announced"}</>}
                        </span>
                      </span>
                      <span className="mt-2.5 flex flex-wrap items-center gap-2">
                        <PublishBadge published={e.published} />
                        <StatusBadge status={e.status} />
                        {categoryLabel(e.category) && <span className="inline-flex h-6 items-center rounded-full border border-line-strong px-2.5 text-xs text-ivory-dim">{categoryLabel(e.category)}</span>}
                        {e.show_on_homepage && (
                          <span className="inline-flex h-6 items-center gap-1.5 rounded-full border border-ivory/35 px-2.5 text-xs font-medium text-ivory"><HomeIcon /> Featured</span>
                        )}
                      </span>
                    </span>
                    <span className="hidden items-center gap-1 text-sm text-mute transition-colors group-hover:text-ivory sm:flex">
                      Edit <ChevronRight className="size-4" />
                    </span>
                  </Link>
                </li>
              );
            })}
          </ul>
        )}
      </Panel>
    </div>
  );
}
