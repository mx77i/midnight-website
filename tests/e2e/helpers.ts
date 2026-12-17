import { createClient } from "@supabase/supabase-js";

export const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "http://127.0.0.1:54321";
export const PUBLISHABLE = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!;
export const SECRET = process.env.SUPABASE_SECRET_KEY!;
export const ADMIN_EMAIL = process.env.E2E_ADMIN_EMAIL ?? "admin@777carclub.test";
export const ADMIN_PASSWORD = process.env.E2E_ADMIN_PASSWORD ?? "local-dev-password-123";

if (!/127\.0\.0\.1|localhost/.test(SUPABASE_URL)) throw new Error("E2E tests only run against local Supabase");

export const service = () => createClient(SUPABASE_URL, SECRET, { auth: { persistSession: false } });
export const anon = () => createClient(SUPABASE_URL, PUBLISHABLE, { auth: { persistSession: false } });

export async function resetRateLimits() {
  await service().from("submission_attempts").delete().gte("id", 0);
}
