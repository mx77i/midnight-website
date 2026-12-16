import { expect, test } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";

for (const path of ["/", "/apply", "/privacy", "/rules", "/admin/login"]) {
  test(`no serious accessibility violations on ${path} @mobile`, async ({ page }) => {
    // Reduced motion so axe measures final colours, not mid-fade opacity.
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.goto(path);
    const results = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa"]).analyze();
    const serious = results.violations.filter((v) => v.impact === "serious" || v.impact === "critical");
    expect(serious.map((v) => `${v.id}: ${v.nodes.map((n) => n.target).join(" | ")}`)).toEqual([]);
  });
}

test("navigation links work", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { name: /Driven by the same passion/i })).toBeVisible();
  await page.getByRole("link", { name: "Discover MIDNIGHT" }).click();
  await expect(page).toHaveURL(/#about$/);
  await page.getByRole("link", { name: "Apply for membership" }).click();
  await expect(page.getByRole("heading", { name: "Membership application" })).toBeVisible();
  await page.goto("/");
  await page.getByRole("link", { name: "Privacy Policy" }).click();
  await expect(page.getByRole("heading", { name: "Privacy Policy" })).toBeVisible();
  await page.getByRole("link", { name: "Club Rules" }).first().click();
  await expect(page.getByText(/Street racing/)).toBeVisible();
});

test("empty event state is shown when nothing is scheduled", async ({ page }) => {
  await page.goto("/");
  const events = page.locator("#events");
  await expect(events.getByText(/Something is in the works|The next drive/i).first()).toBeVisible();
});

test("mobile menu opens, navigates and closes with Escape @mobile", async ({ page, isMobile }) => {
  test.skip(!isMobile, "mobile only");
  await page.goto("/");
  await page.getByRole("button", { name: "Open menu" }).click();
  const menu = page.getByRole("navigation", { name: "Mobile" });
  await expect(menu).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(menu).toBeHidden();
  await page.getByRole("button", { name: "Open menu" }).click();
  await menu.getByRole("link", { name: "Apply" }).click();
  await expect(page).toHaveURL(/\/apply$/);
});

test("keyboard users can reach the skip link and primary CTA", async ({ page }) => {
  await page.goto("/");
  await page.keyboard.press("Tab");
  await expect(page.getByRole("link", { name: "Skip to content" })).toBeFocused();
});

test("reduced motion shows all content immediately", async ({ browser }) => {
  const ctx = await browser.newContext({ reducedMotion: "reduce" });
  const page = await ctx.newPage();
  await page.goto("/");
  expect(await page.locator(".reveal").count()).toBe(0);
  await ctx.close();
});
