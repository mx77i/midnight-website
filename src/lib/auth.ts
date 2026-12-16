import "server-only";
import { cache } from "react";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

type Client = Awaited<ReturnType<typeof createClient>>;
export type AdminUser = { id: string; email: string | null };

/**
 * Verifies the session JWT. With Supabase's asymmetric signing keys this happens locally
 * (no round trip to the Auth server); with legacy symmetric keys supabase-js falls back to
 * asking the Auth server, so it is never weaker than getUser().
 */
async function verifiedUser(supabase: Client): Promise<AdminUser | null> {
  const { data, error } = await supabase.auth.getClaims();
  const claims = data?.claims;
  if (error || !claims?.sub) return null;
  return { id: claims.sub, email: typeof claims.email === "string" ? claims.email : null };
}

/**
 * Server-side gate for every admin page and action. Hiding navigation is not security:
 * this check runs on the server, and RLS (is_admin()) enforces it again in the database.
 * Wrapped in cache() so the layout and the page share one check per request.
 */
export const requireAdmin = cache(async () => {
  const supabase = await createClient();
  const user = await verifiedUser(supabase);
  if (!user) redirect("/admin/login");

  const [{ data: aal }, { data: isAdmin, error }] = await Promise.all([
    supabase.auth.mfa.getAuthenticatorAssuranceLevel(),
    supabase.rpc("is_admin"),
  ]);
  if (aal && aal.nextLevel === "aal2" && aal.currentLevel !== "aal2") {
    redirect("/admin/login?step=mfa");
  }
  if (error || !isAdmin) {
    await supabase.auth.signOut();
    redirect("/admin/login?error=unauthorized");
  }
  return { supabase, user };
});

/** For server actions: same checks, but returns an error instead of redirecting mid-action. */
export async function adminActionContext() {
  const supabase = await createClient();
  const user = await verifiedUser(supabase);
  if (!user) return { ok: false as const, error: "Your session has expired. Please sign in again." };
  const { data: isAdmin } = await supabase.rpc("is_admin");
  if (!isAdmin) return { ok: false as const, error: "You are not authorised to do this." };
  return { ok: true as const, supabase, user };
}
