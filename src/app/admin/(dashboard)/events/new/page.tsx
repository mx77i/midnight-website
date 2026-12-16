import Link from "next/link";
import { requireAdmin } from "@/lib/auth";
import { EventForm } from "@/components/admin/EventForm";
import { ArrowLeft } from "@/components/ui/Icons";

export default async function NewEventPage() {
  await requireAdmin();
  return (
    <div className="space-y-10">
      <Link href="/admin/events" className="inline-flex items-center gap-2 text-xs uppercase tracking-[0.18em] text-mute hover:text-ivory"><ArrowLeft /> Events</Link>
      <h1 className="display text-2xl">New event</h1>
      <EventForm />
    </div>
  );
}
