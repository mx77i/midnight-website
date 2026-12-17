import { NextResponse, after, type NextRequest } from "next/server";
import { createServiceClient } from "@/lib/supabase/service";
import { applicationSchema, fieldErrors, resolveVehicle, DOCUMENTS, MAX_PHOTO_BYTES } from "@/lib/validation";
import { sniffImage } from "@/lib/files";
import { generateReference } from "@/lib/reference";
import { clientHash, consumeRateLimit } from "@/lib/ratelimit";
import { sendEmail } from "@/lib/email/send";
import { adminNewApplicationEmail, applicationReceivedEmail } from "@/lib/email/templates";

const MIN_FILL_MS = 3000;
const BUCKET = "application-photos";

export async function POST(request: NextRequest) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid request." }, { status: 400 });
  }

  const parsed = applicationSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Please check the highlighted fields.", fields: fieldErrors(parsed.error) },
      { status: 422 },
    );
  }
  const input = parsed.data;

  // Anti-spam: bots fill hidden fields and submit instantly.
  if (input.website || Date.now() - input.startedAt < MIN_FILL_MS) {
    return NextResponse.json({ error: "Please take a moment to review your application and try again." }, { status: 400 });
  }

  let db;
  try {
    db = createServiceClient();
  } catch (e) {
    console.error("[apply]", e);
    return NextResponse.json({ error: "Applications are temporarily unavailable." }, { status: 503 });
  }

  try {
    // Duplicate submission (double click, retry after timeout): return the original result.
    const { data: existing } = await db
      .from("applications")
      .select("reference")
      .eq("submission_key", input.submissionKey)
      .maybeSingle();
    if (existing) return NextResponse.json({ reference: existing.reference, duplicate: true });

    const { data: settings } = await db.from("site_settings").select("*").eq("id", 1).single();
    if (settings && !settings.applications_open) {
      return NextResponse.json({ error: "Applications are currently closed." }, { status: 403 });
    }

    if (!(await consumeRateLimit(db, clientHash(request.headers), "application"))) {
      return NextResponse.json({ error: "Too many applications from this connection. Please try again later." }, { status: 429 });
    }

    // Verify every upload server-side: it must exist, be ≤ 10 MB and really be an image
    // of the type its extension claims. A failure names the exact field.
    const uploads: [field: string, path: string][] = [
      ["photo", input.photoPath],
      ...DOCUMENTS.map((d) => [d.key, input.documents[d.key]] as [string, string]),
    ];
    const results = await Promise.all(uploads.map(async ([field, path]) => [field, path, await verifyUpload(db, path)] as const));
    const bad = results.filter(([, , r]) => r !== "ok");
    if (bad.length) {
      const fields: Record<string, string> = {};
      for (const [field, path, r] of bad) {
        if (r === "invalid") await db.storage.from(BUCKET).remove([path]);
        fields[field] = r === "missing" ? "Please upload this photo again." : "Please upload a JPG, PNG or HEIC photo under 10 MB.";
      }
      const missingOnly = bad.every(([, , r]) => r === "missing");
      return NextResponse.json(
        { error: missingOnly ? "Some uploads were not found. Please upload them again." : "That file is not a supported image.", fields },
        { status: 422 },
      );
    }

    const vehicle = resolveVehicle(input);
    const now = new Date().toISOString();
    let reference = "";
    let applicationId = "";
    for (let attempt = 0; attempt < 4; attempt++) {
      reference = generateReference();
      const { data, error } = await db
        .from("applications")
        .insert({
          reference,
          submission_key: input.submissionKey,
          full_name: input.fullName,
          instagram: input.instagram,
          email: input.email,
          whatsapp: input.whatsapp,
          vehicle_type: "car",
          manufacturer: vehicle.manufacturer,
          model: vehicle.model,
          model_not_listed: vehicle.notListed,
          other_vehicle: vehicle.otherVehicle,
          vehicle_notes: input.vehicleNotes ?? null,
          model_year: input.modelYear,
          photo_path: input.photoPath,
          nationality: input.nationality,
          ...Object.fromEntries(DOCUMENTS.map((d) => [d.column, input.documents[d.key]])),
          modifications: input.modifications ?? null,
          referral_source: input.referralSource,
          rules_accepted_at: now,
          privacy_accepted_at: now,
          marketing_opt_in: input.marketingOptIn,
        })
        .select("id")
        .single();
      if (!error && data) {
        applicationId = data.id;
        break;
      }
      if (error?.code === "23505") {
        if (error.message.includes("one_open_per_email")) {
          return NextResponse.json(
            { error: "An application with this email address is already under review. We will be in touch.", fields: { email: "This email already has an application under review." } },
            { status: 409 },
          );
        }
        if (error.message.includes("submission_key")) {
          const { data: again } = await db.from("applications").select("reference").eq("submission_key", input.submissionKey).single();
          return NextResponse.json({ reference: again?.reference, duplicate: true });
        }
        continue; // reference collision: try a new one
      }
      throw error;
    }
    if (!applicationId) throw new Error("could not allocate reference");

    // Notifications run after the response is sent. Failures are logged, never shown as sent.
    after(async () => {
      if (settings?.email_applicants !== false) {
        const r = await sendEmail(input.email, applicationReceivedEmail({ fullName: input.fullName, reference }));
        if (r.status !== "sent") console.info("[apply] applicant email:", r.status);
      }
      if (settings?.notify_admin_on_application && settings.admin_notification_email) {
        const r = await sendEmail(
          settings.admin_notification_email,
          adminNewApplicationEmail({
            fullName: input.fullName,
            instagram: input.instagram,
            vehicle: `${input.modelYear} ${vehicle.manufacturer} ${vehicle.model}`,
            reference,
            notListed: vehicle.notListed,
            otherVehicle: vehicle.otherVehicle,
            applicationId,
          }),
        );
        if (r.status !== "sent") console.info("[apply] admin email:", r.status);
      }
    });

    return NextResponse.json({ reference });
  } catch (e) {
    console.error("[apply]", e);
    return NextResponse.json({ error: "Something went wrong on our side. Your answers are still here — please try again." }, { status: 500 });
  }
}

type Verify = "ok" | "missing" | "invalid";

async function verifyUpload(db: ReturnType<typeof createServiceClient>, path: string): Promise<Verify> {
  const { data: file, error } = await db.storage.from(BUCKET).download(path);
  if (error || !file) return "missing";
  const bytes = new Uint8Array(await file.arrayBuffer());
  const sniffed = sniffImage(bytes.subarray(0, 32));
  const ext = path.split(".").pop();
  const extOk =
    (sniffed === "image/jpeg" && ext === "jpg") ||
    (sniffed === "image/png" && ext === "png") ||
    (sniffed === "image/heic" && ext === "heic");
  return bytes.byteLength <= MAX_PHOTO_BYTES && extOk ? "ok" : "invalid";
}
