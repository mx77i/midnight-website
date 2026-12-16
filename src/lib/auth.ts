import "server-only";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

/**
 * Server-side gate for every admin page and action. Hiding navigation is not security:
 * this check runs on the server, and RLS (is_admin()) enforces it again in the database.
 */
export async function requireAdmin() {
  const supabase = await createClient();
  const { data: userData } = await supabase.auth.getUser();
  const user = userData.user;
  if (!user) redirect("/admin/login");

  const { data: aal } = await supabase.auth.mfa.getAuthenticatorAssuranceLevel();
  if (aal && aal.nextLevel === "aal2" && aal.currentLevel !== "aal2") {
    redirect("/admin/login?step=mfa");
  }

  const { data: isAdmin, error } = await supabase.rpc("is_admin");
  if (error || !isAdmin) {
    await supabase.auth.signOut();
    redirect("/admin/login?error=unauthorized");
  }
  return { supabase, user };
}

/** For server actions: same checks, but returns an error instead of redirecting mid-action. */
export async function adminActionContext() {
  const supabase = await createClient();
  const { data: userData } = await supabase.auth.getUser();
  if (!userData.user) return { ok: false as const, error: "Your session has expired. Please sign in again." };
  const { data: isAdmin } = await supabase.rpc("is_admin");
  if (!isAdmin) return { ok: false as const, error: "You are not authorised to do this." };
  return { ok: true as const, supabase, user: userData.user };
}
