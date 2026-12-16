import { requireAdmin } from "@/lib/auth";
import { EventForm } from "@/components/admin/EventForm";
import { PageHeader } from "@/components/admin/PageHeader";
import { BackLink } from "@/components/admin/ui";

export default async function NewEventPage() {
  await requireAdmin();
  return (
    <div className="space-y-8">
      <PageHeader back={<BackLink href="/admin/events">Events</BackLink>} title="New event" description="Keep it simple: a title, a date, a general location and a photo." />
      <EventForm />
    </div>
  );
}
