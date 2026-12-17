"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { adminActionContext } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { sendEmail, isEmailConfigured } from "@/lib/email/send";
import {
  applicationApprovedEmail,
  applicationRejectedEmail,
  infoRequestedEmail,
} from "@/lib/email/templates";
import { fromDubaiLocalInput } from "@/lib/format";
import { DOCUMENTS, normalizeInstagram, normalizePhone } from "@/lib/validation";
import { isCountryCode } from "@/lib/countries";
import { GALLERY_MAX } from "@/lib/public-data";
import { EVENT_CATEGORIES } from "@/lib/events";

export type ActionResult = { ok: boolean; message?: string; error?: string };

type Ctx = Extract<Awaited<ReturnType<typeof adminActionContext>>, { ok: true }>;

async function audit(ctx: Ctx, action: string, entity: string, entityId: string | null, details: Record<string, unknown> = {}) {
  const { error } = await ctx.supabase.from("admin_audit_log").insert({
    actor: ctx.user.id, action, entity, entity_id: entityId, details,
  });
  if (error) console.error("[audit]", error.message);
}

const str = (fd: FormData, k: string) => {
  const v = fd.get(k);
  return typeof v === "string" ? v.trim() : "";
};
const optional = (fd: FormData, k: string) => str(fd, k) || null;
const uuid = z.uuid();
const SAFE_MEDIA_PATH = /^(events|gallery)\/[0-9a-f-]{36}\.(jpg|png|webp)$/;

// ---------------------------------------------------------------------------
// Session
// ---------------------------------------------------------------------------
export async function signOut() {
  const supabase = await createClient();
  await supabase.auth.signOut();
  redirect("/admin/login");
}

// ---------------------------------------------------------------------------
// Applications
// ---------------------------------------------------------------------------
export async function decideApplication(_prev: ActionResult | null, fd: FormData): Promise<ActionResult> {
  const ctx = await adminActionContext();
  if (!ctx.ok) return { ok: false, error: ctx.error };
  const id = uuid.safeParse(fd.get("id"));
  const decision = z.enum(["approved", "rejected", "info_requested"]).safeParse(fd.get("decision"));
  if (!id.success || !decision.success) return { ok: false, error: "Invalid request." };
  const note = optional(fd, "note")?.slice(0, 2000) ?? null;
  const message = optional(fd, "message")?.slice(0, 2000) ?? null;
  if (decision.data === "info_requested" && !message) {
    return { ok: false, error: "Please write the message to send to the applicant." };
  }

  const { data: result, error } = await ctx.supabase.rpc("decide_application", {
    p_application_id: id.data,
    p_decision: decision.data,
    p_note: note,
    p_message: message,
  });
  if (error) {
    console.error("[decideApplication]", error);
    return { ok: false, error: "The decision could not be saved. Please try again." };
  }
  const changed = (result as { changed?: boolean } | null)?.changed !== false;

  // Notify the applicant (only if a provider is configured and the setting is on).
  let emailNote = "";
  if (changed) {
    const [{ data: app }, { data: settings }] = await Promise.all([
      ctx.supabase.from("applications").select("full_name, email, reference").eq("id", id.data).single(),
      ctx.supabase.from("site_settings").select("email_applicants, instagram_url, contact_email").eq("id", 1).single(),
    ]);
    if (!isEmailConfigured()) {
      emailNote = " Email is not configured, so no email was sent. Contact the applicant directly.";
    } else if (settings?.email_applicants === false) {
      emailNote = " Applicant emails are switched off in Settings.";
    } else if (app) {
      const content =
        decision.data === "approved"
          ? applicationApprovedEmail({ fullName: app.full_name, instagramUrl: settings?.instagram_url })
          : decision.data === "rejected"
            ? applicationRejectedEmail({ fullName: app.full_name })
            : infoRequestedEmail({ fullName: app.full_name, reference: app.reference, message: message!, replyTo: settings?.contact_email });
      const sent = await sendEmail(app.email, content, { replyTo: settings?.contact_email });
      emailNote = sent.status === "sent" ? " The applicant has been emailed." : " The email could not be sent. Contact the applicant directly.";
      await audit(ctx, `email.${decision.data}`, "application", id.data, { status: sent.status });
    }
  }

  revalidatePath("/admin", "layout");
  const label = { approved: "Application approved and member added.", rejected: "Application rejected.", info_requested: "Marked as needing more information." }[decision.data];
  return { ok: true, message: changed ? label + emailNote : "No change: the application already had this status." };
}

export async function saveApplicationNotes(_prev: ActionResult | null, fd: FormData): Promise<ActionResult> {
  const ctx = await adminActionContext();
  if (!ctx.ok) return { ok: false, error: ctx.error };
  const id = uuid.safeParse(fd.get("id"));
  if (!id.success) return { ok: false, error: "Invalid request." };
  const notes = str(fd, "admin_notes").slice(0, 4000) || null;
  const { error } = await ctx.supabase.from("applications").update({ admin_notes: notes }).eq("id", id.data);
  if (error) return { ok: false, error: "Notes could not be saved." };
  await audit(ctx, "application.notes", "application", id.data);
  revalidatePath(`/admin/applications/${id.data}`);
  return { ok: true, message: "Notes saved." };
}

/** Permanently delete an application and its photo (e.g. a data deletion request). */
export async function deleteApplication(_prev: ActionResult | null, fd: FormData): Promise<ActionResult> {
  const ctx = await adminActionContext();
  if (!ctx.ok) return { ok: false, error: ctx.error };
  const id = uuid.safeParse(fd.get("id"));
  if (!id.success) return { ok: false, error: "Invalid request." };
  const { data: app } = await ctx.supabase.from("applications").select(`reference, ${FILE_COLUMNS.join(", ")}`).eq("id", id.data).single<FileRow & { reference: string }>();
  if (!app) return { ok: false, error: "Application not found." };
  const { error } = await ctx.supabase.from("applications").delete().eq("id", id.data);
  if (error) return { ok: false, error: "The application could not be deleted." };
  await ctx.supabase.storage.from("application-photos").remove(filesOf(app));
  await audit(ctx, "application.deleted", "application", id.data, { reference: app.reference });
  revalidatePath("/admin", "layout");
  redirect("/admin/applications?deleted=1");
}

// ---------------------------------------------------------------------------
// Members
// ---------------------------------------------------------------------------
const memberSchema = z.object({
  id: z.uuid(),
  full_name: z.string().trim().min(2).max(120),
  instagram: z.string().transform(normalizeInstagram).pipe(z.string().regex(/^[a-z0-9._]{1,30}$/, "Invalid Instagram username")),
  whatsapp: z.string().transform(normalizePhone).pipe(z.string().regex(/^\+[1-9]\d{6,14}$/, "WhatsApp number needs a country code")),
  vehicle_type: z.enum(["car", "motorcycle"]),
  manufacturer: z.string().trim().min(1).max(60),
  model: z.string().trim().min(1).max(80),
  model_year: z.coerce.number().int().min(1900).max(2100),
  nationality: z.string().transform((v) => v || null).pipe(z.string().refine(isCountryCode, "Unknown nationality").nullable()),
  status: z.enum(["active", "inactive"]),
  notes: z.string().trim().max(4000).transform((v) => v || null),
});

export async function updateMember(_prev: ActionResult | null, fd: FormData): Promise<ActionResult> {
  const ctx = await adminActionContext();
  if (!ctx.ok) return { ok: false, error: ctx.error };
  const parsed = memberSchema.safeParse(Object.fromEntries(fd));
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? "Please check the fields." };
  const { id, ...rest } = parsed.data;
  const { error } = await ctx.supabase.from("members").update(rest).eq("id", id);
  if (error) return { ok: false, error: "Member could not be saved." };
  await audit(ctx, "member.updated", "member", id, { status: rest.status });
  revalidatePath("/admin/members", "layout");
  return { ok: true, message: "Member saved." };
}

export async function removeMember(_prev: ActionResult | null, fd: FormData): Promise<ActionResult> {
  const ctx = await adminActionContext();
  if (!ctx.ok) return { ok: false, error: ctx.error };
  const id = uuid.safeParse(fd.get("id"));
  if (!id.success) return { ok: false, error: "Invalid request." };
  const { data: m } = await ctx.supabase.from("members").select("full_name, email").eq("id", id.data).single();
  const { error } = await ctx.supabase.from("members").delete().eq("id", id.data);
  if (error) return { ok: false, error: "Membership could not be removed." };
  await audit(ctx, "member.removed", "member", id.data, { name: m?.full_name });
  revalidatePath("/admin", "layout");
  redirect("/admin/members?removed=1");
}

// ---------------------------------------------------------------------------
// Events
// ---------------------------------------------------------------------------
const eventSchema = z.object({
  id: z.union([z.uuid(), z.literal("")]),
  title: z.string().trim().min(2, "Please add a title.").max(120),
  starts_at: z.string(),
  location_name: z.string().trim().max(160),
  location_details: z.string().trim().max(1000),
  visibility: z.enum(["public", "members"]),
  description: z.string().trim().max(2000),
  image_path: z.string().refine((v) => v === "" || SAFE_MEDIA_PATH.test(v), "Invalid image."),
  status: z.enum(["upcoming", "completed", "cancelled"]),
  category: z.union([z.literal(""), z.enum(EVENT_CATEGORIES.map((c) => c.value) as [string, ...string[]])]),
  capacity: z.union([z.literal(""), z.coerce.number().int("Capacity must be a whole number.").min(1, "Capacity must be at least 1.").max(10000)]),
});

export async function saveEvent(_prev: ActionResult | null, fd: FormData): Promise<ActionResult> {
  const ctx = await adminActionContext();
  if (!ctx.ok) return { ok: false, error: ctx.error };
  const parsed = eventSchema.safeParse(Object.fromEntries(fd));
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? "Please check the fields." };
  const v = parsed.data;
  const published = fd.get("published") === "on";
  // The homepage feature only applies to a published, upcoming event: a draft can never be featured.
  const showOnHomepage = fd.get("show_on_homepage") === "on" && published && v.status === "upcoming";
  const row = {
    title: v.title,
    starts_at: fromDubaiLocalInput(v.starts_at),
    location_name: v.location_name || null,
    location_details: v.location_details || null,
    visibility: v.visibility,
    description: v.description || null,
    image_path: v.image_path || null,
    status: v.status,
    show_on_homepage: showOnHomepage,
    category: v.category || null,
    capacity: v.capacity === "" ? null : v.capacity,
    published,
  };
  // Only one event can feature on the homepage.
  if (showOnHomepage) {
    let q = ctx.supabase.from("events").update({ show_on_homepage: false }).eq("show_on_homepage", true);
    if (v.id) q = q.neq("id", v.id);
    await q;
  }
  const res = v.id
    ? await ctx.supabase.from("events").update(row).eq("id", v.id).select("id").single()
    : await ctx.supabase.from("events").insert(row).select("id").single();
  if (res.error) {
    console.error("[saveEvent]", res.error);
    return { ok: false, error: "Event could not be saved." };
  }
  await audit(ctx, v.id ? "event.updated" : "event.created", "event", res.data.id, { title: v.title, homepage: showOnHomepage, published });
  revalidatePath("/");
  revalidatePath("/events");
  revalidatePath("/admin/events", "layout");
  if (!v.id) redirect(`/admin/events/${res.data.id}?created=1`);
  return { ok: true, message: "Event saved." };
}

export async function deleteEvent(_prev: ActionResult | null, fd: FormData): Promise<ActionResult> {
  const ctx = await adminActionContext();
  if (!ctx.ok) return { ok: false, error: ctx.error };
  const id = uuid.safeParse(fd.get("id"));
  if (!id.success) return { ok: false, error: "Invalid request." };
  const { data: ev } = await ctx.supabase.from("events").select("image_path, title").eq("id", id.data).single();
  const { error } = await ctx.supabase.from("events").delete().eq("id", id.data);
  if (error) return { ok: false, error: "Event could not be deleted." };
  if (ev?.image_path) await ctx.supabase.storage.from("site-media").remove([ev.image_path]);
  await audit(ctx, "event.deleted", "event", id.data, { title: ev?.title });
  revalidatePath("/");
  revalidatePath("/events");
  redirect("/admin/events");
}

// ---------------------------------------------------------------------------
// Partners
// ---------------------------------------------------------------------------
const partnerSchema = z.object({
  id: z.union([z.uuid(), z.literal("")]),
  business_name: z.string().trim().min(1, "Please add the business name.").max(120),
  contact_person: z.string().trim().max(120),
  email: z.union([z.literal(""), z.email("Invalid email").max(254)]),
  phone: z.string().trim().max(40),
  instagram: z.string().trim().max(60),
  category: z.string().trim().max(60),
  notes: z.string().trim().max(4000),
  status: z.enum(["potential", "contacted", "active", "inactive"]),
});

export async function savePartner(_prev: ActionResult | null, fd: FormData): Promise<ActionResult> {
  const ctx = await adminActionContext();
  if (!ctx.ok) return { ok: false, error: ctx.error };
  const raw = Object.fromEntries(fd);
  if (typeof raw.email === "string") raw.email = raw.email.trim().toLowerCase();
  const parsed = partnerSchema.safeParse(raw);
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? "Please check the fields." };
  const { id, ...v } = parsed.data;
  const row = Object.fromEntries(Object.entries(v).map(([k, val]) => [k, val === "" ? null : val]));
  if (row.instagram) row.instagram = normalizeInstagram(String(row.instagram));
  const res = id
    ? await ctx.supabase.from("partners").update(row).eq("id", id).select("id").single()
    : await ctx.supabase.from("partners").insert(row).select("id").single();
  if (res.error) return { ok: false, error: "Partner could not be saved." };
  await audit(ctx, id ? "partner.updated" : "partner.created", "partner", res.data.id, { name: v.business_name });
  revalidatePath("/admin/partners", "layout");
  if (!id) redirect("/admin/partners?created=1");
  return { ok: true, message: "Partner saved." };
}

export async function deletePartner(_prev: ActionResult | null, fd: FormData): Promise<ActionResult> {
  const ctx = await adminActionContext();
  if (!ctx.ok) return { ok: false, error: ctx.error };
  const id = uuid.safeParse(fd.get("id"));
  if (!id.success) return { ok: false, error: "Invalid request." };
  const { error } = await ctx.supabase.from("partners").delete().eq("id", id.data);
  if (error) return { ok: false, error: "Partner could not be deleted." };
  await audit(ctx, "partner.deleted", "partner", id.data);
  revalidatePath("/admin/partners");
  redirect("/admin/partners");
}

// ---------------------------------------------------------------------------
// Settings
// ---------------------------------------------------------------------------
const settingsSchema = z.object({
  contact_email: z.union([z.literal(""), z.email("Contact email is not valid")]),
  instagram_url: z.union([z.literal(""), z.string().regex(/^https:\/\/(www\.)?instagram\.com\/[A-Za-z0-9._]+\/?$/, "Use a full link like https://instagram.com/777carclub")]),
  about_text: z.string().trim().max(600, "About text must be under 600 characters."),
  admin_notification_email: z.union([z.literal(""), z.email("Notification email is not valid")]),
});

export async function saveSettings(_prev: ActionResult | null, fd: FormData): Promise<ActionResult> {
  const ctx = await adminActionContext();
  if (!ctx.ok) return { ok: false, error: ctx.error };
  const raw = Object.fromEntries(["contact_email", "instagram_url", "about_text", "admin_notification_email"].map((k) => [k, str(fd, k)]));
  const parsed = settingsSchema.safeParse(raw);
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? "Please check the fields." };
  const v = parsed.data;
  const row = {
    contact_email: v.contact_email || null,
    instagram_url: v.instagram_url || null,
    about_text: v.about_text || null,
    admin_notification_email: v.admin_notification_email || null,
    applications_open: fd.get("applications_open") === "on",
    notify_admin_on_application: fd.get("notify_admin_on_application") === "on",
    email_applicants: fd.get("email_applicants") === "on",
  };
  const { error } = await ctx.supabase.from("site_settings").update(row).eq("id", 1);
  if (error) return { ok: false, error: "Settings could not be saved." };
  await audit(ctx, "settings.updated", "settings", "1", { applications_open: row.applications_open });
  revalidatePath("/", "layout");
  return { ok: true, message: "Settings saved." };
}

export async function addGalleryImage(_prev: ActionResult | null, fd: FormData): Promise<ActionResult> {
  const ctx = await adminActionContext();
  if (!ctx.ok) return { ok: false, error: ctx.error };
  const path = str(fd, "image_path");
  const alt = str(fd, "alt").slice(0, 200);
  if (!SAFE_MEDIA_PATH.test(path) || !path.startsWith("gallery/")) return { ok: false, error: "Please upload an image first." };
  if (!alt) return { ok: false, error: "Please describe the photo (used for accessibility)." };
  const { count } = await ctx.supabase.from("gallery_images").select("id", { count: "exact", head: true });
  if ((count ?? 0) >= GALLERY_MAX) return { ok: false, error: `The gallery holds up to ${GALLERY_MAX} photos. Remove one first.` };
  const { error } = await ctx.supabase.from("gallery_images").insert({ image_path: path, alt, sort_order: (count ?? 0) + 1 });
  if (error) return { ok: false, error: "Photo could not be added." };
  await audit(ctx, "gallery.added", "gallery", null, { path });
  revalidatePath("/gallery");
  revalidatePath("/admin", "layout");
  return { ok: true, message: "Photo added to the gallery." };
}

export async function removeGalleryImage(_prev: ActionResult | null, fd: FormData): Promise<ActionResult> {
  const ctx = await adminActionContext();
  if (!ctx.ok) return { ok: false, error: ctx.error };
  const id = uuid.safeParse(fd.get("id"));
  if (!id.success) return { ok: false, error: "Invalid request." };
  const { data: img } = await ctx.supabase.from("gallery_images").select("image_path").eq("id", id.data).single();
  const { error } = await ctx.supabase.from("gallery_images").delete().eq("id", id.data);
  if (error) return { ok: false, error: "Photo could not be removed." };
  if (img) await ctx.supabase.storage.from("site-media").remove([img.image_path]);
  await audit(ctx, "gallery.removed", "gallery", id.data);
  revalidatePath("/gallery");
  revalidatePath("/admin", "layout");
  return { ok: true, message: "Photo removed." };
}

/**
 * Data retention: delete rejected applications (and their photos) whose decision is older
 * than N months. Approved applications are kept as the member's record of joining.
 */
export async function purgeOldApplications(_prev: ActionResult | null, fd: FormData): Promise<ActionResult> {
  const ctx = await adminActionContext();
  if (!ctx.ok) return { ok: false, error: ctx.error };
  const months = z.coerce.number().int().min(1).max(60).safeParse(fd.get("months"));
  if (!months.success) return { ok: false, error: "Choose a period." };
  const cutoff = new Date();
  cutoff.setMonth(cutoff.getMonth() - months.data);
  const { data: old, error } = await ctx.supabase
    .from("applications")
    .select(`id, ${FILE_COLUMNS.join(", ")}`)
    .eq("status", "rejected")
    .lt("decided_at", cutoff.toISOString())
    .returns<(FileRow & { id: string })[]>();
  if (error) return { ok: false, error: "Could not look up old applications." };

  // Abandoned uploads: photos uploaded more than a day ago that never became an application.
  let orphans = 0;
  const { data: incoming } = await ctx.supabase.storage.from("application-photos").list("incoming", { limit: 1000, sortBy: { column: "created_at", order: "asc" } });
  const dayAgo = Date.now() - 24 * 3600 * 1000;
  const stale = (incoming ?? []).filter((f) => f.created_at && new Date(f.created_at).getTime() < dayAgo).map((f) => `incoming/${f.name}`);
  if (stale.length) {
    // A file is in use if ANY application column points at it (main photo or a document).
    const usedSet = new Set<string>();
    for (const col of FILE_COLUMNS) {
      const { data: used, error: usedError } = await ctx.supabase.from("applications").select(col).in(col, stale);
      if (usedError) return { ok: false, error: "Could not check uploads. Nothing was deleted." };
      for (const u of (used ?? []) as unknown as Record<string, string>[]) usedSet.add(u[col]);
    }
    const remove = stale.filter((p) => !usedSet.has(p));
    if (remove.length) {
      await ctx.supabase.storage.from("application-photos").remove(remove);
      orphans = remove.length;
    }
  }

  if (old?.length) {
    const { error: delError } = await ctx.supabase.from("applications").delete().in("id", old.map((a) => a.id));
    if (delError) return { ok: false, error: "Could not delete old applications." };
    await ctx.supabase.storage.from("application-photos").remove(old.flatMap(filesOf));
  }
  await audit(ctx, "retention.purge", "application", null, { count: old?.length ?? 0, orphans, months: months.data });
  revalidatePath("/admin", "layout");
  const n = old?.length ?? 0;
  if (!n && !orphans) return { ok: true, message: "Nothing to delete." };
  return { ok: true, message: `Deleted ${n} rejected application${n === 1 ? "" : "s"} and ${orphans} abandoned upload${orphans === 1 ? "" : "s"}.` };
}

/** Every applications column that points at a private file in application-photos. */
const FILE_COLUMNS = ["photo_path", ...DOCUMENTS.map((d) => d.column)] as const;
type FileRow = Partial<Record<(typeof FILE_COLUMNS)[number], string | null>>;
const filesOf = (row: FileRow) => FILE_COLUMNS.map((c) => row[c]).filter((p): p is string => !!p);

/** Replace the attendance list of one event with the members ticked in the form. */
export async function saveAttendance(_prev: ActionResult | null, fd: FormData): Promise<ActionResult> {
  const ctx = await adminActionContext();
  if (!ctx.ok) return { ok: false, error: ctx.error };
  const eventId = uuid.safeParse(fd.get("event_id"));
  const members = z.array(z.uuid()).max(5000).safeParse(fd.getAll("member"));
  if (!eventId.success || !members.success) return { ok: false, error: "Invalid request." };
  const ids = [...new Set(members.data)];
  const { data: current, error: readError } = await ctx.supabase.from("event_attendance").select("member_id").eq("event_id", eventId.data);
  if (readError) return { ok: false, error: "Attendance could not be loaded." };
  const before = new Set((current ?? []).map((r) => r.member_id as string));
  const add = ids.filter((m) => !before.has(m));
  const remove = [...before].filter((m) => !ids.includes(m));
  if (add.length) {
    const { error } = await ctx.supabase.from("event_attendance").insert(add.map((member_id) => ({ event_id: eventId.data, member_id })));
    if (error) return { ok: false, error: "Attendance could not be saved." };
  }
  if (remove.length) {
    const { error } = await ctx.supabase.from("event_attendance").delete().eq("event_id", eventId.data).in("member_id", remove);
    if (error) return { ok: false, error: "Attendance could not be saved." };
  }
  await audit(ctx, "event.attendance", "event", eventId.data, { attended: ids.length, added: add.length, removed: remove.length });
  revalidatePath(`/admin/events/${eventId.data}`);
  revalidatePath("/admin/stats");
  return { ok: true, message: `Attendance saved: ${ids.length} ${ids.length === 1 ? "member" : "members"}.` };
}
