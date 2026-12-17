import { expect, test, type Page } from "@playwright/test";
import { randomUUID } from "node:crypto";
import { readFileSync } from "node:fs";
import path from "node:path";
import { ADMIN_EMAIL, ADMIN_PASSWORD, anon, service } from "./helpers";

async function login(page: Page) {
  await page.goto("/admin/login");
  await page.getByLabel("Email").fill(ADMIN_EMAIL);
  await page.getByLabel("Password").fill(ADMIN_PASSWORD);
  await page.getByRole("button", { name: "Sign in" }).click();
  await expect(page.getByRole("heading", { name: "Dashboard" })).toBeVisible();
}

async function seedApplication(name: string, make = "Ferrari", model = "Roma") {
  const db = service();
  const p = `incoming/${randomUUID()}.jpg`;
  await db.storage.from("application-photos").upload(p, readFileSync(path.join(__dirname, "fixtures/car.jpg")), { contentType: "image/jpeg" });
  const email = `e2e-admin-${randomUUID().slice(0, 8)}@example.com`;
  const { data, error } = await db.from("applications").insert({
    reference: `777-2026-${randomUUID().replace(/-/g, "").slice(0, 6).toUpperCase()}`, submission_key: randomUUID(),
    full_name: name, instagram: "e2e_" + randomUUID().slice(0, 6), email, whatsapp: "+971500000000",
    vehicle_type: "car", manufacturer: make, model, model_year: 2024, photo_path: p,
    rules_accepted_at: new Date().toISOString(), privacy_accepted_at: new Date().toISOString(),
  }).select("id, email").single();
  if (error) throw error;
  return data;
}

test.afterAll(async () => {
  const db = service();
  await db.from("members").delete().like("email", "e2e-admin-%");
  await db.from("applications").delete().like("email", "e2e-admin-%");
});

test("wrong password is refused", async ({ page }) => {
  await page.goto("/admin/login");
  await page.getByLabel("Email").fill(ADMIN_EMAIL);
  await page.getByLabel("Password").fill("wrong-password-xyz");
  await page.getByRole("button", { name: "Sign in" }).click();
  await expect(page.getByText("Incorrect email or password.")).toBeVisible();
});

test("a signed-in non-admin user gets no data", async () => {
  const db = service();
  const email = `e2e-nonadmin-${Date.now()}@example.com`;
  const { data: u } = await db.auth.admin.createUser({ email, password: "non-admin-password-1", email_confirm: true });
  const client = anon();
  await client.auth.signInWithPassword({ email, password: "non-admin-password-1" });
  const { data } = await client.from("applications").select("id").limit(1);
  expect(data ?? []).toHaveLength(0);
  const { data: isAdmin } = await client.rpc("is_admin");
  expect(isAdmin).toBe(false);
  await db.auth.admin.deleteUser(u.user!.id);
});

test("approve creates exactly one member; counts come from the database", async ({ page }) => {
  const app = await seedApplication("E2E Approve Me");
  await login(page);
  const db0 = service();
  const { count: pending } = await db0.from("applications").select("id", { count: "exact", head: true }).in("status", ["pending", "info_requested"]);
  await expect(page.getByTestId("count-pending")).toHaveText(String(pending));
  await page.goto("/admin/applications");
  const { count: before } = await db0.from("applications").select("id", { count: "exact", head: true }).eq("status", "approved");
  await expect(page.getByTestId("count-approved")).toHaveText(String(before));

  await page.goto(`/admin/applications/${app.id}`);
  await expect(page.getByRole("heading", { name: "E2E Approve Me" })).toBeVisible();
  await expect(page.locator("img[alt*='submitted by E2E Approve Me']")).toBeVisible();
  await page.getByRole("button", { name: "Approve" }).first().click();
  await page.getByRole("dialog").getByRole("button", { name: "Approve" }).click();
  await expect(page.getByRole("dialog")).toBeHidden();
  await page.reload();
  await expect(page.getByText("Approved").first()).toBeVisible();

  const { data: members } = await service().from("members").select("*").eq("email", app.email);
  expect(members).toHaveLength(1);
  const { data: row } = await service().from("applications").select("decided_at, status").eq("id", app.id).single();
  expect(row?.status).toBe("approved");
  expect(row?.decided_at).not.toBeNull();

  await page.goto("/admin/members?q=E2E+Approve");
  await expect(page.getByRole("link", { name: "E2E Approve Me" }).first()).toBeVisible();
  const csv = await page.request.get("/admin/members/export");
  expect(csv.headers()["content-type"]).toContain("text/csv");
  expect(await csv.text()).toContain("E2E Approve Me");
});

test("reject with a private note, and request more information", async ({ page }) => {
  const a = await seedApplication("E2E Reject Me");
  const b = await seedApplication("E2E Need Info");
  await login(page);
  await page.goto(`/admin/applications/${a.id}`);
  await page.getByRole("button", { name: "Reject" }).first().click();
  await page.getByRole("dialog").getByLabel("Private note (optional)").fill("Vehicle not eligible");
  await page.getByRole("dialog").getByRole("button", { name: "Reject" }).click();
  await expect(page.getByRole("dialog")).toBeHidden();

  await page.goto(`/admin/applications/${b.id}`);
  await page.getByRole("button", { name: "Request information" }).click();
  // An empty message is blocked (the dialog stays open).
  await page.getByRole("dialog").getByRole("button", { name: "Send request" }).click();
  await expect(page.getByRole("dialog")).toBeVisible();
  await page.getByRole("dialog").getByLabel("Message to the applicant").fill("Please send a side-on photo.");
  await page.getByRole("dialog").getByRole("button", { name: "Send request" }).click();
  await expect(page.getByRole("dialog")).toBeHidden();

  const db = service();
  const { data: ra } = await db.from("applications").select("status, decision_note, decided_at").eq("id", a.id).single();
  expect(ra).toMatchObject({ status: "rejected", decision_note: "Vehicle not eligible" });
  expect(ra?.decided_at).not.toBeNull();
  const { data: rb } = await db.from("applications").select("status, info_request_message").eq("id", b.id).single();
  expect(rb).toMatchObject({ status: "info_requested", info_request_message: "Please send a side-on photo." });
  const { count } = await db.from("members").select("id", { count: "exact", head: true }).in("email", [a.email, b.email]);
  expect(count).toBe(0);
});

test("search and filters", async ({ page }) => {
  await seedApplication("E2E Searchable Person", "Lamborghini", "Huracán");
  await login(page);
  await page.goto("/admin/applications?q=Lamborghini");
  await expect(page.getByText("E2E Searchable Person").first()).toBeVisible();
  await page.goto("/admin/applications?q=zzzz-no-match");
  await expect(page.getByText("No applications match these filters.")).toBeVisible();
  await page.goto("/admin/applications?status=rejected&q=Lamborghini");
  await expect(page.getByText("No applications match these filters.")).toBeVisible();
  // Old bookmarked links to /admin?q=… still land on the list.
  await page.goto("/admin?q=Lamborghini");
  await expect(page).toHaveURL(/\/admin\/applications\?q=Lamborghini/);
  await expect(page.getByText("E2E Searchable Person").first()).toBeVisible();
});

test("draft events stay private; published events appear on the website", async ({ page }) => {
  await service().from("events").delete().like("title", "E2E%");
  await login(page);
  await page.goto("/admin/events/new");
  await page.getByLabel("Title").fill("E2E Sunrise Drive");
  await page.getByLabel("Date and time (Dubai)").fill("2027-02-20T06:00");
  await page.getByLabel("Category").selectOption("drive");
  await page.getByLabel("Capacity (cars)").fill("25");
  await page.getByLabel("Location (public)").fill("Hatta");
  await page.getByRole("button", { name: "Create event" }).click();
  await expect(page.getByText("Event created.")).toBeVisible();

  // Draft: not on the website, not returned by the public API.
  const { data: pub1 } = await anon().rpc("public_events");
  expect((pub1 ?? []).map((e: { title: string }) => e.title)).not.toContain("E2E Sunrise Drive");
  await page.goto("/events");
  await expect(page.getByText("E2E Sunrise Drive")).toHaveCount(0);

  const { data: ev } = await service().from("events").select("id").eq("title", "E2E Sunrise Drive").single();
  await page.goto(`/admin/events/${ev!.id}`);
  await page.getByLabel("Published on the website").check();
  await page.getByLabel("Feature first on the homepage").check();
  await page.getByRole("button", { name: "Save event" }).click();
  await expect(page.getByText(/saved|updated/i).first()).toBeVisible();

  await page.goto("/events");
  await expect(page.getByRole("heading", { name: "E2E Sunrise Drive" })).toBeVisible();
  await expect(page.getByText("Hatta").first()).toBeVisible();
  await expect(page.getByText("25 cars").first()).toBeVisible();
  await page.goto("/");
  await expect(page.getByRole("heading", { name: "E2E Sunrise Drive" })).toBeVisible();
  await service().from("events").delete().like("title", "E2E%");
});

test("dashboard lists vehicles that need review", async ({ page }) => {
  const db = service();
  const p = `incoming/${randomUUID()}.jpg`;
  await db.from("applications").insert({
    reference: `777-2026-${randomUUID().replace(/-/g, "").slice(0, 6).toUpperCase()}`, submission_key: randomUUID(),
    full_name: "E2E Classic Owner", instagram: "e2e_" + randomUUID().slice(0, 6), email: `e2e-admin-${randomUUID().slice(0, 8)}@example.com`,
    whatsapp: "+971500000000", vehicle_type: "car", manufacturer: "Jaguar", model: "E-Type", model_year: 1964, photo_path: p,
    model_not_listed: true, other_vehicle: true, vehicle_notes: "Series 1",
    rules_accepted_at: new Date().toISOString(), privacy_accepted_at: new Date().toISOString(),
  });
  await login(page);
  await page.getByRole("link", { name: /needs? manual review/ }).click();
  await expect(page).toHaveURL(/review=1/);
  await expect(page.getByText("E2E Classic Owner").first()).toBeVisible();
  await expect(page.getByText("Other / classic").first()).toBeVisible();
});

test("application shows nationality and the private verification photos", async ({ page }) => {
  const db = service();
  const img = readFileSync(path.join(__dirname, "fixtures/car.jpg"));
  const cols = ["car_front_path", "car_rear_path", "mulkiya_front_path", "mulkiya_back_path", "licence_front_path", "licence_back_path"];
  const docs: Record<string, string> = {};
  for (const c of cols) {
    docs[c] = `incoming/${randomUUID()}.jpg`;
    await db.storage.from("application-photos").upload(docs[c], img, { contentType: "image/jpeg" });
  }
  const app = await seedApplication("E2E Documents Person");
  await db.from("applications").update({ nationality: "LB", ...docs }).eq("id", app.id);
  await login(page);
  await page.goto(`/admin/applications/${app.id}`);
  await expect(page.getByText("Lebanon")).toBeVisible();
  const panel = page.getByRole("region", { name: "Verification photos" });
  for (const label of ["Car, front", "Car, rear", "Mulkiya, front", "Mulkiya, back", "Driving licence, front", "Driving licence, back"]) {
    await expect(panel.getByRole("img", { name: new RegExp(`^${label}, E2E Documents Person$`) })).toBeVisible();
  }
  // Signed links only: the bucket stays private.
  const { data } = await anon().storage.from("application-photos").download(docs.mulkiya_front_path);
  expect(data).toBeNull();
});

test("attendance is recorded per event and feeds the member record and Stats", async ({ page }) => {
  const db = service();
  await db.from("events").delete().like("title", "E2E%");
  const email = `e2e-admin-${randomUUID().slice(0, 8)}@example.com`;
  const { data: member } = await db.from("members").insert({
    full_name: "E2E Regular Driver", instagram: "e2e_" + randomUUID().slice(0, 6), email, whatsapp: "+971500000000",
    vehicle_type: "car", manufacturer: "Porsche", model: "911 GT3", model_year: 2023, nationality: "AE", status: "active",
  }).select("id").single();
  const { data: ev } = await db.from("events").insert({
    title: "E2E Past Drive", starts_at: new Date(Date.now() - 7 * 86400_000).toISOString(), status: "completed", visibility: "public", published: true, capacity: 30,
  }).select("id").single();

  await login(page);
  await page.goto(`/admin/events/${ev!.id}`);
  const attendance = page.getByRole("region", { name: "Attendance" });
  await attendance.getByLabel("Search members").fill("E2E Regular");
  await attendance.getByRole("checkbox").first().check();
  await attendance.getByRole("button", { name: "Save attendance" }).click();
  await expect(page.getByText(/Attendance saved: 1 member/)).toBeVisible();
  const { count } = await db.from("event_attendance").select("member_id", { count: "exact", head: true }).eq("event_id", ev!.id);
  expect(count).toBe(1);

  await page.goto(`/admin/members/${member!.id}`);
  await expect(page.getByRole("link", { name: /E2E Past Drive/ })).toBeVisible();

  await page.goto("/admin/stats");
  await expect(page.getByRole("heading", { name: "Stats", level: 1 })).toBeVisible();
  await expect(page.getByRole("listitem", { name: /^E2E Past Drive: 1 member of 30/ })).toBeVisible();
  await expect(page.getByRole("listitem", { name: /^1 event: [1-9]\d* members?/ })).toBeVisible();
  await expect(page.getByRole("img", { name: /^members: .*United Arab Emirates/ })).toBeVisible();

  await db.from("events").delete().eq("id", ev!.id);
});
