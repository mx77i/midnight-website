import Link from "next/link";
import { requireAdmin } from "@/lib/auth";
import { formatDateTime } from "@/lib/format";
import { PageHeader } from "@/components/admin/PageHeader";
import { StatusBadge } from "@/components/admin/StatusBadge";
import { ButtonLink } from "@/components/ui/Button";

export default async function EventsPage() {
  const { supabase } = await requireAdmin();
  const { data: events, error } = await supabase.from("events")
    .select("id, title, starts_at, status, visibility, show_on_homepage")
    .order("starts_at", { ascending: false, nullsFirst: true });
  return (
    <div className="space-y-10">
      <PageHeader title="Events" description="The event marked for the homepage appears as “The next drive”." actions={<ButtonLink href="/admin/events/new">New event</ButtonLink>} />
      {error ? <p role="alert" className="text-danger">Events could not be loaded.</p> : !events?.length ? (
        <div className="border border-dashed border-line px-6 py-16 text-center">
          <p>No events yet.</p>
          <p className="mt-2 text-sm text-mute">Until you add one, the homepage says “Something is in the works.”</p>
        </div>
      ) : (
        <ul className="divide-y divide-line border-y border-line">
          {events.map((e) => (
            <li key={e.id}>
              <Link href={`/admin/events/${e.id}`} className="flex flex-col gap-2 py-5 hover:bg-ink-2 sm:flex-row sm:items-center sm:justify-between sm:px-2">
                <span>
                  <span className="block font-medium">{e.title}</span>
                  <span className="block text-sm text-mute">{e.starts_at ? formatDateTime(e.starts_at) : "Date to be announced"} · {e.visibility === "members" ? "Members only" : "Public"}</span>
                </span>
                <span className="flex items-center gap-2">
                  {e.show_on_homepage && <span className="text-[0.625rem] uppercase tracking-[0.16em] text-ivory">On homepage</span>}
                  <StatusBadge status={e.status} />
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
