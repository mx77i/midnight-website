import { NextResponse, type NextRequest } from "next/server";
import { randomUUID } from "node:crypto";
import { createServiceClient } from "@/lib/supabase/service";
import { uploadRequestSchema } from "@/lib/validation";
import { EXTENSION_FOR } from "@/lib/files";
import { clientHash, consumeRateLimit } from "@/lib/ratelimit";

/**
 * Issues a one-time signed upload URL into the PRIVATE application-photos bucket.
 * Files go straight from the browser to storage (no 4.5 MB serverless body limit); the
 * application endpoint then verifies the uploaded bytes before accepting them.
 */
export async function POST(request: NextRequest) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid request." }, { status: 400 });
  }
  const parsed = uploadRequestSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "Invalid file." }, { status: 400 });
  }

  try {
    const db = createServiceClient();
    const { data: settings } = await db.from("site_settings").select("applications_open").eq("id", 1).single();
    if (settings && !settings.applications_open) {
      return NextResponse.json({ error: "Applications are currently closed." }, { status: 403 });
    }
    if (!(await consumeRateLimit(db, clientHash(request.headers), "upload"))) {
      return NextResponse.json({ error: "Too many attempts. Please try again in an hour." }, { status: 429 });
    }
    const path = `incoming/${randomUUID()}.${EXTENSION_FOR[parsed.data.contentType]}`;
    const { data, error } = await db.storage.from("application-photos").createSignedUploadUrl(path);
    if (error || !data) throw error ?? new Error("no upload url");
    return NextResponse.json({ path: data.path, token: data.token });
  } catch (e) {
    console.error("[apply/upload-url]", e);
    return NextResponse.json({ error: "We could not prepare the upload. Please try again." }, { status: 500 });
  }
}
