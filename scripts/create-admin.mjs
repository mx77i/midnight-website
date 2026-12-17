#!/usr/bin/env node
/**
 * Create (or promote) the 777 Car Club administrator. Public sign-up is disabled, so this is the
 * only way to get an admin account.
 *
 *   node --env-file=.env.local scripts/create-admin.mjs founder@example.com 'a-long-unique-password'
 *
 * Needs NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SECRET_KEY in the environment.
 */
import { createClient } from "@supabase/supabase-js";

const [email, password] = process.argv.slice(2);
if (!email || !password) {
  console.error("Usage: node --env-file=.env.local scripts/create-admin.mjs <email> <password>");
  process.exit(1);
}
if (password.length < 12) {
  console.error("Use a password of at least 12 characters.");
  process.exit(1);
}
const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const key = process.env.SUPABASE_SECRET_KEY;
if (!url || !key) {
  console.error("Missing NEXT_PUBLIC_SUPABASE_URL or SUPABASE_SECRET_KEY.");
  process.exit(1);
}
const db = createClient(url, key, { auth: { persistSession: false } });

let userId;
const { data: created, error } = await db.auth.admin.createUser({ email, password, email_confirm: true });
if (error) {
  // Already exists? Find and promote.
  const { data: list } = await db.auth.admin.listUsers({ perPage: 1000 });
  const existing = list?.users.find((u) => u.email?.toLowerCase() === email.toLowerCase());
  if (!existing) {
    console.error("Could not create user:", error.message);
    process.exit(1);
  }
  userId = existing.id;
  console.log("User exists; granting admin role.");
} else {
  userId = created.user.id;
}
const { error: adminError } = await db.from("admins").upsert({ user_id: userId });
if (adminError) {
  console.error("Could not grant admin:", adminError.message);
  process.exit(1);
}
console.log(`Admin ready: ${email}. Sign in at /admin/login and turn on two-factor in Settings.`);
