import { ActionForm } from "./ActionForm";
import { MediaUpload } from "./MediaUpload";
import { Panel, PanelHeader } from "./ui";
import { Field, Input, Select, Switch, Textarea } from "@/components/ui/Field";
import { saveEvent } from "@/app/admin/actions";
import { toDubaiLocalInput } from "@/lib/format";
import { EVENT_CATEGORIES } from "@/lib/events";

export type EventRow = {
  id: string; title: string; starts_at: string | null; location_name: string | null; location_details: string | null;
  visibility: "public" | "members"; description: string | null; image_path: string | null;
  status: "upcoming" | "completed" | "cancelled"; show_on_homepage: boolean;
  category: string | null; capacity: number | null; published: boolean;
};

export function EventForm({ event }: { event?: EventRow }) {
  return (
    <ActionForm action={saveEvent} submitLabel={event ? "Save event" : "Create event"} className="max-w-3xl space-y-6">
      <input type="hidden" name="id" value={event?.id ?? ""} />
      <Panel>
        <PanelHeader title="Details" />
        <div className="space-y-6 p-5 sm:p-6">
          <Field id="title" label="Title" required><Input id="title" name="title" defaultValue={event?.title} required maxLength={120} placeholder="e.g. Hatta Sunrise Drive" /></Field>
          <div className="grid gap-6 sm:grid-cols-2">
            <Field id="starts_at" label="Date and time (Dubai)" optional hint="Leave empty to show “To be announced”.">
              <Input id="starts_at" name="starts_at" type="datetime-local" defaultValue={toDubaiLocalInput(event?.starts_at)} />
            </Field>
            <Field id="status" label="Status" required>
              <Select id="status" name="status" defaultValue={event?.status ?? "upcoming"}>
                <option value="upcoming">Upcoming</option><option value="completed">Completed</option><option value="cancelled">Cancelled</option>
              </Select>
            </Field>
          </div>
          <div className="grid gap-6 sm:grid-cols-2">
            <Field id="category" label="Category" optional>
              <Select id="category" name="category" defaultValue={event?.category ?? ""}>
                <option value="">No category</option>
                {EVENT_CATEGORIES.map((c) => <option key={c.value} value={c.value}>{c.label}</option>)}
              </Select>
            </Field>
            <Field id="capacity" label="Capacity (cars)" optional hint="Shown on the website when set. Leave empty if not applicable.">
              <Input id="capacity" name="capacity" type="number" inputMode="numeric" min={1} max={10000} defaultValue={event?.capacity ?? ""} />
            </Field>
          </div>
          <Field id="description" label="Description" optional>
            <Textarea id="description" name="description" rows={4} defaultValue={event?.description ?? ""} maxLength={2000} />
          </Field>
        </div>
      </Panel>

      <Panel>
        <PanelHeader title="Location" description="Members-only events never show the location publicly." />
        <div className="space-y-6 p-5 sm:p-6">
          <Field id="visibility" label="Visibility" required>
            <Select id="visibility" name="visibility" defaultValue={event?.visibility ?? "public"}>
              <option value="public">Public: location shown on the website</option>
              <option value="members">Members only: location hidden publicly</option>
            </Select>
          </Field>
          <div className="grid gap-6 sm:grid-cols-2">
            <Field id="location_name" label="Location (public)" optional hint="General area only, e.g. Hatta. Shown only for public events.">
              <Input id="location_name" name="location_name" defaultValue={event?.location_name ?? ""} maxLength={160} placeholder="e.g. Hatta, Dubai" />
            </Field>
            <Field id="location_details" label="Private meeting details" optional hint="Never shown on the website.">
              <Textarea id="location_details" name="location_details" rows={2} defaultValue={event?.location_details ?? ""} maxLength={1000} placeholder="Exact meeting point, pin, notes" />
            </Field>
          </div>
        </div>
      </Panel>

      <Panel>
        <PanelHeader title="Image and publishing" description="Drafts are never shown on the website." />
        <div className="space-y-6 p-5 sm:p-6">
          <MediaUpload folder="events" label="Event image" initialPath={event?.image_path ?? ""} />
          <div className="flex items-start justify-between gap-6 border-t border-line pt-6">
            <label htmlFor="published" className="cursor-pointer">
              <span className="block text-sm font-medium">Published on the website</span>
              <span id="published-hint" className="mt-1 block text-small text-mute">Off keeps the event as a private draft. Turn on when the details are confirmed.</span>
            </label>
            <Switch id="published" name="published" defaultChecked={event?.published ?? false} describedBy="published-hint" />
          </div>
          <div className="flex items-start justify-between gap-6 border-t border-line pt-6">
            <label htmlFor="show_on_homepage" className="cursor-pointer">
              <span className="block text-sm font-medium">Feature first on the homepage</span>
              <span id="show_on_homepage-hint" className="mt-1 block text-small text-mute">Optional. Only one event at a time, and only while it is published and upcoming.</span>
            </label>
            <Switch id="show_on_homepage" name="show_on_homepage" defaultChecked={event?.show_on_homepage ?? false} describedBy="show_on_homepage-hint" />
          </div>
        </div>
      </Panel>
    </ActionForm>
  );
}
