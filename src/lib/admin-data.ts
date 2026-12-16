import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";

/** Strip characters that have meaning in PostgREST filter syntax. */
export function safeSearch(q: string | undefined | null) {
  return (q ?? "").replace(/[,()*%\\:"']/g, " ").replace(/\s+/g, " ").trim().slice(0, 60);
}

export async function signedPhotoUrls(supabase: SupabaseClient, paths: string[], expiresIn = 600) {
  const out = new Map<string, string>();
  if (!paths.length) return out;
  const { data } = await supabase.storage.from("application-photos").createSignedUrls(paths, expiresIn);
  for (const d of data ?? []) if (d.path && d.signedUrl) out.set(d.path, d.signedUrl);
  return out;
}

export function one(v: string | string[] | undefined) {
  return Array.isArray(v) ? v[0] : v;
}
