import Link from "next/link";
import { notFound } from "next/navigation";
import { z } from "zod";
import { requireAdmin } from "@/lib/auth";
import { EventForm, type EventRow } from "@/components/admin/EventForm";
import { ConfirmAction } from "@/components/admin/ConfirmAction";
import { ArrowLeft } from "@/components/ui/Icons";
import { deleteEvent } from "@/app/admin/actions";

export default async function EditEventPage({ params, searchParams }: PageProps<"/admin/events/[id]">) {
  const { id } = await params;
  const sp = await searchParams;
  if (!z.uuid().safeParse(id).success) notFound();
  const { supabase } = await requireAdmin();
  const { data: event } = await supabase.from("events").select("*").eq("id", id).maybeSingle<EventRow>();
  if (!event) notFound();
  return (
    <div className="space-y-10">
      <Link href="/admin/events" className="inline-flex items-center gap-2 text-xs uppercase tracking-[0.18em] text-mute hover:text-ivory"><ArrowLeft /> Events</Link>
      <div>
        <h1 className="display text-2xl">{event.title}</h1>
        {sp.created && <p role="status" className="mt-3 text-sm text-mute">Event created.</p>}
      </div>
      <EventForm event={event} />
      <section className="border-t border-line pt-10">
        <ConfirmAction action={deleteEvent} hidden={{ id: event.id }} trigger="Delete event" triggerVariant="danger"
          title="Delete this event?" body="The event and its image will be removed. This cannot be undone." confirmLabel="Delete" confirmVariant="danger" />
      </section>
    </div>
  );
}
