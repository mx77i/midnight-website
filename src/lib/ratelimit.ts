import "server-only";
import { createHmac } from "node:crypto";
import type { SupabaseClient } from "@supabase/supabase-js";

export function clientHash(headers: Headers): string {
  const ip =
    headers.get("x-real-ip") ??
    headers.get("x-forwarded-for")?.split(",")[0]?.trim() ??
    "unknown";
  const salt = process.env.RATE_LIMIT_SALT ?? process.env.SUPABASE_SECRET_KEY ?? "midnight";
  return createHmac("sha256", salt).update(ip).digest("hex").slice(0, 32);
}

export const LIMITS = {
  // Each application uploads 7 images; leave room for replacing a few and one retry.
  upload: { max: 40, windowMinutes: 60 },
  application: { max: 3, windowMinutes: 60 },
} as const;

/** Returns true if the action is allowed and records the attempt. */
export async function consumeRateLimit(
  db: SupabaseClient,
  hash: string,
  kind: keyof typeof LIMITS,
): Promise<boolean> {
  const { max, windowMinutes } = LIMITS[kind];
  const since = new Date(Date.now() - windowMinutes * 60_000).toISOString();
  const { count, error } = await db
    .from("submission_attempts")
    .select("id", { count: "exact", head: true })
    .eq("client_hash", hash)
    .eq("kind", kind)
    .gte("created_at", since);
  if (error) throw error;
  if ((count ?? 0) >= max) return false;
  const { error: insertError } = await db.from("submission_attempts").insert({ client_hash: hash, kind });
  if (insertError) throw insertError;
  return true;
}
