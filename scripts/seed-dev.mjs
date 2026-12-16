#!/usr/bin/env node
/**
 * DEVELOPMENT ONLY: fills a LOCAL database with clearly fictional sample data so the
 * dashboard can be exercised. Refuses to run against anything but localhost.
 *
 *   node --env-file=.env.local scripts/seed-dev.mjs
 */
import { createClient } from "@supabase/supabase-js";
import { randomUUID } from "node:crypto";
import { readFileSync } from "node:fs";

const url = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "";
if (!/^https?:\/\/(127\.0\.0\.1|localhost)(:\d+)?/.test(url)) {
  console.error("Refusing to seed a non-local database:", url);
  process.exit(1);
}
const db = createClient(url, process.env.SUPABASE_SECRET_KEY, { auth: { persistSession: false } });
const photo = readFileSync(new URL("../public/images/preview/g-porsche.jpg", import.meta.url));

const people = [
  ["Sample Applicant One", "sample.one", "car", "Porsche", "911 GT3", 2023, false],
  ["Sample Applicant Two", "sample.two", "car", "BMW", "M4", 2024, false],
  ["Sample Applicant Three", "sample.three", "motorcycle", "Ducati", "Panigale V4", 2024, false],
  ["Sample Applicant Four", "sample.four", "car", "Pagani", "Huayra", 2019, true],
  ["Sample Applicant Five", "sample.five", "car", "Audi", "RS 6 Avant", 2023, false],
];
for (const [i, [name, ig, type, make, model, year, notListed]] of people.entries()) {
  const path = `incoming/${randomUUID()}.jpg`;
  await db.storage.from("application-photos").upload(path, photo, { contentType: "image/jpeg" });
  const { error } = await db.from("applications").insert({
    reference: `MAC-2026-DEMOX${i}`,
    submission_key: randomUUID(),
    full_name: name, instagram: ig, email: `${ig.replace(".", "")}@example.com`, whatsapp: `+97150000000${i}`,
    vehicle_type: type, manufacturer: make, model, model_year: year, model_not_listed: notListed,
    photo_path: path, rules_accepted_at: new Date().toISOString(), privacy_accepted_at: new Date().toISOString(),
    submitted_at: new Date(Date.now() - i * 86400000).toISOString(),
  });
  if (error) console.error(name, error.message);
}
console.log("Seeded", people.length, "sample applications (local only).");
