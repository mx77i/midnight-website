import Image from "next/image";
import { formatEventDate } from "@/lib/format";
import { categoryLabel } from "@/lib/events";
import { publicMediaUrl, type PublicEventListItem } from "@/lib/public-data";
import { ArrowUpRight, LockIcon } from "@/components/ui/Icons";

export function EventCard({ event, past = false }: { event: PublicEventListItem; past?: boolean }) {
  const when = event.starts_at ? formatEventDate(event.starts_at) : null;
  const category = categoryLabel(event.category);
  return (
    <article className={`group grid h-full overflow-hidden rounded-[var(--radius-panel)] border border-line bg-ink-2 sm:grid-cols-[minmax(0,2fr)_minmax(0,3fr)] ${past ? "opacity-90" : ""}`}>
      <div className="relative aspect-[16/10] bg-ink-3 sm:aspect-auto sm:min-h-64">
        {event.image_path ? (
          <Image src={publicMediaUrl(event.image_path)} alt="" fill sizes="(min-width: 1024px) 20vw, (min-width: 640px) 40vw, 100vw"
            className={`object-cover transition-transform duration-[1200ms] ease-[var(--ease-out-soft)] group-hover:scale-[1.03] ${past ? "grayscale-[40%]" : ""}`} />
        ) : (
          <div aria-hidden="true" className="absolute inset-0 flex items-end bg-[radial-gradient(120%_80%_at_0%_100%,rgb(214_176_120/0.12),transparent_60%)] p-5">
            <span className="text-5xl font-bold tracking-[-0.05em] text-ivory/10">777</span>
          </div>
        )}
      </div>
      <div className="flex flex-col p-6 sm:p-7">
        <div className="flex flex-wrap items-center gap-2 text-small">
          {category && <span className="rounded-full border border-gold/40 px-2.5 py-0.5 font-medium text-gold">{category}</span>}
          {past && <span className="rounded-full border border-line-strong px-2.5 py-0.5 text-mute">Past event</span>}
        </div>
        <h3 className="mt-4 text-2xl font-semibold leading-tight tracking-[-0.02em]">{event.title}</h3>
        {event.description && <p className="mt-3 line-clamp-4 whitespace-pre-line leading-relaxed text-mute">{event.description}</p>}
        <dl className="mt-auto grid grid-cols-2 gap-x-6 gap-y-4 border-t border-line pt-5 text-sm">
          <div>
            <dt className="meta">Date</dt>
            <dd className="mt-1.5 text-ivory">{when ? <>{when.weekday}, {when.date}</> : "To be announced"}</dd>
          </div>
          <div>
            <dt className="meta">Time</dt>
            <dd className="mt-1.5 text-ivory">{when ? `${when.time} (Dubai)` : "To be announced"}</dd>
          </div>
          <div className={event.capacity ? "" : "col-span-2"}>
            <dt className="meta">Location</dt>
            <dd className="mt-1.5 text-ivory">
              {event.visibility === "members" ? (
                <span className="inline-flex items-center gap-2"><LockIcon /> Shared with members</span>
              ) : (
                event.location_name || "To be announced"
              )}
            </dd>
          </div>
          {event.capacity ? (
            <div>
              <dt className="meta">Capacity</dt>
              <dd className="mt-1.5 text-ivory">{event.capacity} cars</dd>
            </div>
          ) : null}
        </dl>
      </div>
    </article>
  );
}

/** Intentional empty state: no fictional events, just an honest note and where to hear first. */
export function NoUpcomingEvents({ instagramUrl }: { instagramUrl: string | null }) {
  return (
    <div className="relative overflow-hidden rounded-[var(--radius-panel)] border border-line bg-ink-2 px-6 py-14 sm:px-12 sm:py-20">
      {/* Decorative numerals drawn with CSS content so they are not read or contrast-checked as text. */}
      <span aria-hidden="true" className="pointer-events-none absolute -right-4 -bottom-10 select-none text-[12rem] font-bold leading-none tracking-[-0.06em] text-ivory/[0.035] before:content-['777'] sm:text-[18rem]" />
      <div className="relative max-w-xl">
        <span aria-hidden="true" className="block h-px w-10 bg-gold" />
        <p className="display mt-8 text-[clamp(2rem,4.4vw,3.5rem)]">The next drive is coming.</p>
        <p className="mt-5 text-lg leading-relaxed text-mute">New experiences are being prepared. Check back for upcoming announcements.</p>
        {instagramUrl && (
          <a href={instagramUrl} target="_blank" rel="noopener noreferrer"
            className="mt-8 inline-flex items-center gap-2 border-b border-gold/60 pb-1 text-sm font-medium text-ivory transition-colors hover:border-gold">
            Follow on Instagram <ArrowUpRight />
          </a>
        )}
      </div>
    </div>
  );
}
