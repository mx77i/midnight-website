import { expect, test, type Page } from "@playwright/test";
import path from "node:path";
import { resetRateLimits, service } from "./helpers";

const PHOTO = path.join(__dirname, "fixtures/car.jpg");
const FAKE = path.join(__dirname, "fixtures/not-an-image.jpg");

// Required fields carry a visual "*" that Playwright includes in the accessible name.
const named = (label: string) => new RegExp(`^${label.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}\\*?$`);
const combo = (page: Page, label: string) => page.getByRole("combobox", { name: named(label) });
const textbox = (page: Page, label: string) => page.getByRole("textbox", { name: named(label) });

async function pick(page: Page, label: string, search: string, option: string | RegExp) {
  const box = combo(page, label);
  await box.click();
  await box.fill(search);
  await page.getByRole("option", { name: option, exact: typeof option === "string" }).click();
}

async function step1(page: Page, email: string, phone = "+971 50 555 0101") {
  await page.getByLabel("Full name").fill("E2E Applicant");
  await page.getByLabel("Instagram username").fill("@e2e.applicant");
  await textbox(page, "Email address").fill(email);
  await page.getByLabel("WhatsApp / mobile number").fill(phone);
  await pick(page, "Nationality", "emir", "United Arab Emirates");
  await page.getByRole("button", { name: "Continue" }).click();
}

const DOC_LABELS = ["Car, front", "Car, rear", "Mulkiya, front", "Mulkiya, back", "Driving licence, front", "Driving licence, back"];
async function addDocuments(page: Page) {
  for (const label of DOC_LABELS) await page.getByLabel(label, { exact: true }).setInputFiles(PHOTO);
}

async function step2(page: Page, opts: { photo?: string } = {}) {
  await pick(page, "Manufacturer", "bm", "BMW");
  await pick(page, "Model", "m3", "M3 CS");
  await pick(page, "Model year", "2022", "2022");
  await page.locator('input[name="photo"]').setInputFiles(opts.photo ?? PHOTO);
  await addDocuments(page);
  await page.getByRole("button", { name: "Continue" }).click();
}

async function step3(page: Page) {
  await pick(page, "How did you hear about 777 Car Club?", "insta", "Instagram");
  await page.getByLabel(/Club Rules/).check();
  await page.getByLabel(/Privacy Policy/).check();
}

async function fill(page: Page, email: string, opts: { photo?: string } = {}) {
  await step1(page, email);
  await step2(page, opts);
  await step3(page);
}

test.beforeEach(async () => {
  await resetRateLimits();
  // Only clear leftovers from earlier runs: desktop and mobile projects run in parallel.
  await service().from("applications").delete().like("email", "e2e-%").lt("submitted_at", new Date(Date.now() - 10 * 60_000).toISOString());
});

test("each step validates before continuing and keeps entered data when going back", async ({ page }) => {
  await page.goto("/apply");
  await expect(page.getByRole("heading", { name: "Personal information" })).toBeVisible();
  await page.getByRole("button", { name: "Continue" }).click();
  await expect(page.getByText("Please enter your full name.")).toBeVisible();
  await expect(page.getByLabel("Full name")).toBeFocused();

  await page.getByLabel("Full name").fill("E2E Applicant");
  await page.getByLabel("Instagram username").fill("e2e.applicant");
  await textbox(page, "Email address").fill("not-an-email");
  await page.getByLabel("WhatsApp / mobile number").fill("12345");
  await page.getByRole("button", { name: "Continue" }).click();
  await expect(page.getByText(/valid email address/)).toBeVisible();
  await expect(page.getByText(/include your country code/)).toBeVisible();
  await expect(page.getByText("Please select your nationality.")).toBeVisible();
  await pick(page, "Nationality", "leb", "Lebanon");

  await textbox(page, "Email address").fill("e2e-steps@example.com");
  await page.getByLabel("WhatsApp / mobile number").fill("050 555 0101");
  await page.getByRole("button", { name: "Continue" }).click();
  await expect(page.getByRole("heading", { name: "Vehicle information" })).toBeVisible();
  await page.getByRole("button", { name: "Continue" }).click();
  await expect(page.getByText("Please select a manufacturer.")).toBeVisible();
  await expect(page.getByText("Please add a photo of your vehicle.")).toBeVisible();
  await expect(page.getByText("Please add: mulkiya, front.")).toBeVisible();
  await expect(page.getByText("Please add: driving licence, back.")).toBeVisible();

  await page.getByRole("button", { name: "Back", exact: true }).click();
  await expect(page.getByLabel("Full name")).toHaveValue("E2E Applicant");
  await expect(page.getByLabel("WhatsApp / mobile number")).toHaveValue("050 555 0101");
});

test("manufacturer list is the approved one, models depend on it and reset when it changes", async ({ page }) => {
  await page.goto("/apply");
  await step1(page, "e2e-catalogue@example.com");
  const make = combo(page, "Manufacturer");
  await make.click();
  await expect(page.getByRole("option")).toHaveCount(26); // 25 approved + Other / classic vehicle
  await expect(page.getByRole("option", { name: "Other / classic vehicle" })).toBeVisible();
  await make.fill("nissan");
  await expect(page.getByText(/Not in the list/)).toBeVisible();
  await page.keyboard.press("Escape");

  await pick(page, "Manufacturer", "porsche", "Porsche");
  await pick(page, "Model", "gt3 rs", "911 GT3 RS");
  await pick(page, "Manufacturer", "ferr", "Ferrari");
  await expect(combo(page, "Model")).toHaveValue("");
  await combo(page, "Model").click();
  await expect(page.getByRole("option", { name: "911 GT3 RS" })).toHaveCount(0);
  await page.getByRole("option", { name: "My model isn't listed" }).click();
  await expect(page.getByLabel("Your model")).toBeVisible();
});

test("a complete application is accepted, stored privately, and duplicates are blocked @mobile", async ({ page }) => {
  const email = `e2e-${Date.now()}@example.com`;
  await page.goto("/apply");
  await fill(page, email);
  await expect(page.getByText("2022 BMW M3 CS")).toBeVisible();
  await page.waitForTimeout(3100); // anti-bot minimum fill time
  await page.getByRole("button", { name: "Submit application" }).click();
  await expect(page.getByRole("heading", { name: "Application received." })).toBeVisible({ timeout: 20_000 });
  const ref = await page.getByTestId("application-reference").innerText();
  expect(ref).toMatch(/^777-\d{4}-[A-Z0-9]{6}$/);

  const { data: row } = await service().from("applications").select("*").eq("reference", ref).single();
  expect(row.status).toBe("pending");
  expect(row.instagram).toBe("e2e.applicant");
  expect(row.whatsapp).toBe("+971505550101");
  expect(row.manufacturer).toBe("BMW");
  expect(row.model).toBe("M3 CS");
  expect(row.model_not_listed).toBe(false);
  expect(row.other_vehicle).toBe(false);
  expect(row.photo_path).toMatch(/^incoming\/.+\.jpg$/);
  expect(row.nationality).toBe("AE");
  expect(row.referral_source).toBe("Instagram");
  const docs = ["car_front_path", "car_rear_path", "mulkiya_front_path", "mulkiya_back_path", "licence_front_path", "licence_back_path"].map((c) => row[c]);
  for (const d of docs) expect(d).toMatch(/^incoming\/.+\.jpg$/);
  expect(new Set([row.photo_path, ...docs]).size).toBe(7);

  // Same email again while the first is under review -> friendly refusal, back on the step with the email.
  await resetRateLimits(); // other tests submit in parallel from the same address
  await page.goto("/apply");
  await fill(page, email);
  await page.waitForTimeout(3100);
  await page.getByRole("button", { name: "Submit application" }).click();
  await expect(page.getByText(/already has an application under review/).first()).toBeVisible({ timeout: 20_000 });
  await expect(page.getByLabel("Full name")).toHaveValue("E2E Applicant");
});

test("an unlisted model is stored and flagged for review", async ({ page }) => {
  const email = `e2e-unlisted-${Date.now()}@example.com`;
  await page.goto("/apply");
  await step1(page, email, "055 555 0102");
  await pick(page, "Manufacturer", "aud", "Audi");
  await pick(page, "Model", "", "My model isn't listed");
  await page.getByLabel("Your model").fill("RS 6 GT");
  await pick(page, "Model year", "2024", "2024");
  await page.locator('input[name="photo"]').setInputFiles(PHOTO);
  await addDocuments(page);
  await page.getByRole("button", { name: "Continue" }).click();
  await expect(page.getByText("Reviewed individually", { exact: true })).toBeVisible();
  await step3(page);
  await page.waitForTimeout(3100);
  await page.getByRole("button", { name: "Submit application" }).click();
  const ref = await page.getByTestId("application-reference").innerText({ timeout: 20_000 });
  const { data: row } = await service().from("applications").select("*").eq("reference", ref).single();
  expect(row).toMatchObject({ manufacturer: "Audi", model: "RS 6 GT", model_not_listed: true, other_vehicle: false, whatsapp: "+971555550102" });
});

test("an Other / classic vehicle is stored with year and explanation, and flagged", async ({ page }) => {
  const email = `e2e-classic-${Date.now()}@example.com`;
  await page.goto("/apply");
  await step1(page, email, "+44 7700 900123");
  await pick(page, "Manufacturer", "", "Other / classic vehicle");
  await expect(combo(page, "Model")).toHaveCount(0);
  await textbox(page, "Manufacturer").fill("Mercedes-Benz");
  await textbox(page, "Model").fill("300 SL Gullwing");
  await pick(page, "Model year", "1955", "1955");
  await page.locator('input[name="photo"]').setInputFiles(PHOTO);
  await addDocuments(page);
  await page.getByLabel("Tell us about the car").fill("Matching numbers, restored in 2019.");
  await page.getByRole("button", { name: "Continue" }).click();
  await step3(page);
  await page.waitForTimeout(3100);
  await page.getByRole("button", { name: "Submit application" }).click();
  const ref = await page.getByTestId("application-reference").innerText({ timeout: 20_000 });
  const { data: row } = await service().from("applications").select("*").eq("reference", ref).single();
  expect(row).toMatchObject({
    manufacturer: "Mercedes-Benz", model: "300 SL Gullwing", model_year: 1955,
    model_not_listed: true, other_vehicle: true, vehicle_notes: "Matching numbers, restored in 2019.", whatsapp: "+447700900123",
  });
});

test("a file that is not really an image is rejected by the server", async ({ page }) => {
  await page.goto("/apply");
  await fill(page, `e2e-fake-${Date.now()}@example.com`, { photo: FAKE });
  await page.waitForTimeout(3100);
  await page.getByRole("button", { name: "Submit application" }).click();
  await expect(page.getByText("Please upload a JPG, PNG or HEIC photo under 10 MB.")).toBeVisible({ timeout: 20_000 });
  await expect(page.getByRole("heading", { name: "Vehicle information" })).toBeVisible();
});

test("the API rejects bots, unapproved vehicles and bad uploads", async ({ request }) => {
  const bot = await request.post("/api/apply", { data: { website: "spam" } });
  expect(bot.status()).toBe(422);
  const big = await request.post("/api/apply/upload-url", { data: { contentType: "image/jpeg", size: 50 * 1024 * 1024 } });
  expect(big.status()).toBe(400);
  const svg = await request.post("/api/apply/upload-url", { data: { contentType: "image/svg+xml", size: 1000 } });
  expect(svg.status()).toBe(400);
  const nissan = await request.post("/api/apply", {
    data: {
      submissionKey: crypto.randomUUID(), startedAt: Date.now() - 10_000, fullName: "Bot", instagram: "bot", email: "e2e-bot@example.com",
      whatsapp: "+971500000000", nationality: "AE", manufacturer: "Nissan", model: "GT-R", modelYear: 2024, photoPath: `incoming/${crypto.randomUUID()}.jpg`,
      documents: Object.fromEntries(["carFront", "carRear", "mulkiyaFront", "mulkiyaBack", "licenceFront", "licenceBack"].map((k) => [k, `incoming/${crypto.randomUUID()}.jpg`])),
      referralSource: "Instagram", acceptRules: true, acceptPrivacy: true,
    },
  });
  expect(nissan.status()).toBe(422);
  expect((await nissan.json()).fields.manufacturer).toBeTruthy();
});

test("how you heard about us is required on the review step", async ({ page }) => {
  await page.goto("/apply");
  await step1(page, `e2e-referral-${Date.now()}@example.com`);
  await step2(page);
  await page.getByLabel(/Club Rules/).check();
  await page.getByLabel(/Privacy Policy/).check();
  await page.getByRole("button", { name: "Submit application" }).click();
  await expect(page.getByText("Please tell us how you heard about 777 Car Club.")).toBeVisible();
});

test("the API rejects applications without the verification photos or nationality", async ({ request }) => {
  const res = await request.post("/api/apply", {
    data: {
      submissionKey: crypto.randomUUID(), startedAt: Date.now() - 10_000, fullName: "No Docs", instagram: "nodocs", email: "e2e-nodocs@example.com",
      whatsapp: "+971500000000", manufacturer: "BMW", model: "M3 CS", modelYear: 2024, photoPath: `incoming/${crypto.randomUUID()}.jpg`,
      referralSource: "Instagram", acceptRules: true, acceptPrivacy: true,
    },
  });
  expect(res.status()).toBe(422);
  const json = await res.json();
  expect(json.fields.nationality).toBeTruthy();
  expect(json.fields.documents ?? json.fields.carFront).toBeTruthy();
});
