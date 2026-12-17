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
const photo = readFileSync(new URL("../tests/e2e/fixtures/car.jpg", import.meta.url));

const people = [
  ["Sample Applicant One", "sample.one", "Porsche", "911 GT3", 2023, false, false, null],
  ["Sample Applicant Two", "sample.two", "BMW", "M4 CS", 2024, false, false, null],
  ["Sample Applicant Three", "sample.three", "Ferrari", "296 GTB", 2024, false, false, null],
  ["Sample Applicant Four", "sample.four", "Mercedes-Benz", "300 SL Gullwing", 1955, true, true, "Sample classic: matching numbers, restored."],
  ["Sample Applicant Five", "sample.five", "Audi", "RS 6 GT", 2024, true, false, null],
];
for (const [i, [name, ig, make, model, year, notListed, other, notes]] of people.entries()) {
  const path = `incoming/${randomUUID()}.jpg`;
  await db.storage.from("application-photos").upload(path, photo, { contentType: "image/jpeg" });
  const { error } = await db.from("applications").insert({
    reference: `777-2026-DEMOX${i}`,
    submission_key: randomUUID(),
    full_name: name, instagram: ig, email: `${ig.replace(".", "")}@example.com`, whatsapp: `+97150000000${i}`,
    vehicle_type: "car", manufacturer: make, model, model_year: year, model_not_listed: notListed,
    other_vehicle: other, vehicle_notes: notes,
    photo_path: path, rules_accepted_at: new Date().toISOString(), privacy_accepted_at: new Date().toISOString(),
    submitted_at: new Date(Date.now() - i * 86400000).toISOString(),
  });
  if (error) console.error(name, error.message);
}
console.log("Seeded", people.length, "sample applications (local only).");
