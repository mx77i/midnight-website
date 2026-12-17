import { notFound } from "next/navigation";
import { z } from "zod";
import { requireAdmin } from "@/lib/auth";
import { EventForm, type EventRow } from "@/components/admin/EventForm";
import { ConfirmAction } from "@/components/admin/ConfirmAction";
import { PageHeader } from "@/components/admin/PageHeader";
import { BackLink } from "@/components/admin/ui";
import { StatusBadge } from "@/components/admin/StatusBadge";
import { deleteEvent } from "@/app/admin/actions";
import { AttendanceForm } from "@/components/admin/AttendanceForm";
import { Panel, PanelHeader } from "@/components/admin/ui";

export default async function EditEventPage({ params, searchParams }: PageProps<"/admin/events/[id]">) {
  const { id } = await params;
  const sp = await searchParams;
  if (!z.uuid().safeParse(id).success) notFound();
  const { supabase } = await requireAdmin();
  const { data: event } = await supabase.from("events").select("*").eq("id", id).maybeSingle<EventRow>();
  if (!event) notFound();
  const [{ data: members }, { data: attendance }] = await Promise.all([
    supabase.from("members").select("id, full_name, manufacturer, model").eq("status", "active").order("full_name").limit(5000),
    supabase.from("event_attendance").select("member_id").eq("event_id", id),
  ]);
  return (
    <div className="space-y-8">
      <PageHeader back={<BackLink href="/admin/events">Events</BackLink>} title={event.title}
        meta={<>
          <StatusBadge status={event.status} />
          {sp.created && <p role="status" className="text-sm text-ivory-dim">Event created.</p>}
        </>} />
      <EventForm event={event} />
      <Panel className="max-w-3xl" aria-labelledby="h-attendance">
        <PanelHeader id="h-attendance" title="Attendance" description="Tick the members who came. Used for the Stats page and each member's record." />
        <AttendanceForm eventId={event.id} members={members ?? []} attended={(attendance ?? []).map((a) => a.member_id)} />
      </Panel>
      <section className="flex max-w-3xl flex-col gap-4 rounded-[var(--radius-panel)] border border-danger/20 px-5 py-5 sm:flex-row sm:items-center sm:justify-between sm:px-6">
        <div>
          <h2 className="text-body font-semibold">Delete event</h2>
          <p className="mt-1 text-sm text-mute">The event and its image will be removed.</p>
        </div>
        <ConfirmAction action={deleteEvent} hidden={{ id: event.id }} trigger="Delete event" triggerVariant="danger"
          title="Delete this event?" body="The event and its image will be removed. This cannot be undone." confirmLabel="Delete" confirmVariant="danger" />
      </section>
    </div>
  );
}
