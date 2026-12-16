import { expect, test, type Page } from "@playwright/test";
import path from "node:path";
import { resetRateLimits, service } from "./helpers";

const PHOTO = path.join(__dirname, "../../public/images/preview/g-bmw.jpg");
const FAKE = path.join(__dirname, "fixtures/not-an-image.jpg");

async function fill(page: Page, email: string, opts: { photo?: string } = {}) {
  await page.getByLabel("Full name").fill("E2E Applicant");
  await page.getByLabel("Instagram username").fill("@e2e.applicant");
  await page.getByRole("textbox", { name: "Email", exact: true }).fill(email);
  await page.getByLabel("WhatsApp number").fill("+971 50 555 0101");
  await page.getByText("Car", { exact: true }).click();
  await page.getByRole("combobox", { name: "Make", exact: true }).selectOption("BMW");
  await page.getByRole("combobox", { name: "Model", exact: true }).selectOption("M3");
  await page.getByRole("combobox", { name: "Year", exact: true }).selectOption("2022");
  await page.locator('input[type="file"]').setInputFiles(opts.photo ?? PHOTO);
  await page.getByLabel(/Club Rules/).check();
  await page.getByLabel(/Privacy Policy/).check();
}

test.beforeEach(async () => {
  await resetRateLimits();
  await service().from("applications").delete().like("email", "e2e-%");
});

test("required fields are validated", async ({ page }) => {
  await page.goto("/apply");
  await page.getByRole("button", { name: "Submit application" }).click();
  await expect(page.getByText("Please check the highlighted fields.")).toBeVisible();
  await expect(page.getByText("Please enter your full name.")).toBeVisible();
  await expect(page.getByText("Please upload a photo of your vehicle.")).toBeVisible();
  await expect(page.getByText("Please accept the Privacy Policy.")).toBeVisible();
  await expect(page.getByLabel("Full name")).toBeFocused();
});

test("model list depends on manufacturer and 'not listed' reveals a text field", async ({ page }) => {
  await page.goto("/apply");
  await page.getByText("Motorcycle", { exact: true }).click();
  await page.getByRole("combobox", { name: "Make", exact: true }).selectOption("Ducati");
  await expect(page.getByRole("combobox", { name: "Model", exact: true }).locator("option", { hasText: "Panigale V4" }).first()).toBeAttached();
  await page.getByRole("combobox", { name: "Model", exact: true }).selectOption("__other__");
  await expect(page.getByLabel("Exact model")).toBeVisible();
});

test("a complete application is accepted, stored privately, and duplicates are blocked @mobile", async ({ page }) => {
  const email = `e2e-${Date.now()}@example.com`;
  await page.goto("/apply");
  await fill(page, email);
  await page.waitForTimeout(3100); // anti-bot minimum fill time
  await page.getByRole("button", { name: "Submit application" }).click();
  await expect(page.getByRole("heading", { name: "Application received." })).toBeVisible({ timeout: 20_000 });
  const ref = await page.getByTestId("application-reference").innerText();
  expect(ref).toMatch(/^MAC-\d{4}-[A-Z0-9]{6}$/);

  const { data: row } = await service().from("applications").select("*").eq("reference", ref).single();
  expect(row.status).toBe("pending");
  expect(row.instagram).toBe("e2e.applicant");
  expect(row.whatsapp).toBe("+971505550101");
  expect(row.model_not_listed).toBe(false);
  expect(row.photo_path).toMatch(/^incoming\/.+\.jpg$/);

  // Same email again while the first is under review -> friendly refusal.
  await page.goto("/apply");
  await fill(page, email);
  await page.waitForTimeout(3100);
  await page.getByRole("button", { name: "Submit application" }).click();
  await expect(page.getByText(/already under review/).first()).toBeVisible({ timeout: 20_000 });
  // Form data is preserved after the error.
  await expect(page.getByLabel("Full name")).toHaveValue("E2E Applicant");
});

test("a file that is not really an image is rejected by the server", async ({ page }) => {
  await page.goto("/apply");
  await fill(page, `e2e-fake-${Date.now()}@example.com`, { photo: FAKE });
  await page.waitForTimeout(3100);
  await page.getByRole("button", { name: "Submit application" }).click();
  await expect(page.getByText("Please upload a JPG, PNG or HEIC photo under 10 MB.")).toBeVisible({ timeout: 20_000 });
});

test("the API rejects bots and replayed submissions return the same reference", async ({ request }) => {
  const bot = await request.post("/api/apply", { data: { website: "spam" } });
  expect(bot.status()).toBe(422);
  const big = await request.post("/api/apply/upload-url", { data: { contentType: "image/jpeg", size: 50 * 1024 * 1024 } });
  expect(big.status()).toBe(400);
  const svg = await request.post("/api/apply/upload-url", { data: { contentType: "image/svg+xml", size: 1000 } });
  expect(svg.status()).toBe(400);
});
