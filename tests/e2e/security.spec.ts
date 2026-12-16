import { expect, test } from "@playwright/test";
import { anon, service } from "./helpers";

test.describe("database and storage access rules", () => {
  test("public visitors cannot read private tables", async () => {
    const db = anon();
    for (const table of ["applications", "members", "events", "partners", "site_settings", "admin_audit_log", "admins", "submission_attempts"]) {
      const { data } = await db.from(table).select("*").limit(5);
      expect(data ?? [], `${table} must be empty for anon`).toHaveLength(0);
    }
  });

  test("public visitors cannot insert applications directly", async () => {
    const { error } = await anon().from("applications").insert({ full_name: "x" });
    expect(error).not.toBeNull();
  });

  test("public visitors cannot download applicant photos", async () => {
    const { data: app } = await service().from("applications").select("photo_path").limit(1).single();
    test.skip(!app, "needs at least one application");
    const { data, error } = await anon().storage.from("application-photos").download(app!.photo_path);
    expect(data).toBeNull();
    expect(error).not.toBeNull();
    const { error: signErr } = await anon().storage.from("application-photos").createSignedUrl(app!.photo_path, 60);
    expect(signErr).not.toBeNull();
  });

  test("anon cannot call the decision function", async () => {
    const { error } = await anon().rpc("decide_application", { p_application_id: crypto.randomUUID(), p_decision: "approved" });
    expect(error).not.toBeNull();
  });

  test("members-only events never expose location publicly", async () => {
    const db = service();
    await db.from("events").update({ show_on_homepage: false }).eq("show_on_homepage", true);
    const { data: ev } = await db.from("events").insert({
      title: "E2E private drive", visibility: "members", location_name: "SECRET-SPOT", location_details: "PIN-123", status: "upcoming", show_on_homepage: true, published: true,
    }).select("id").single();
    const { data } = await anon().rpc("public_homepage_event").maybeSingle<Record<string, unknown>>();
    expect(data?.title).toBe("E2E private drive");
    expect(data?.location_name).toBeNull();
    expect(JSON.stringify(data)).not.toContain("PIN-123");
    const { data: list } = await anon().rpc("public_events");
    const row = (list as Record<string, unknown>[]).find((e) => e.id === ev!.id);
    expect(row?.location_name).toBeNull();
    expect(JSON.stringify(list)).not.toContain("PIN-123");
    expect(JSON.stringify(list)).not.toContain("SECRET-SPOT");
    await db.from("events").delete().eq("id", ev!.id);
  });

  test("draft events are never returned publicly", async () => {
    const db = service();
    const { data: ev } = await db.from("events").insert({ title: "E2E draft only", visibility: "public", status: "upcoming", published: false }).select("id").single();
    const { data: list } = await anon().rpc("public_events");
    expect((list as { id: string }[]).some((e) => e.id === ev!.id)).toBe(false);
    const { data: direct } = await anon().from("events").select("id").eq("id", ev!.id);
    expect(direct ?? []).toHaveLength(0);
    await db.from("events").delete().eq("id", ev!.id);
  });

  test("admin pages redirect when signed out", async ({ page }) => {
    for (const path of ["/admin", "/admin/members", "/admin/settings", "/admin/applications/00000000-0000-0000-0000-000000000000"]) {
      await page.goto(path);
      await expect(page).toHaveURL(/\/admin\/login/);
    }
    const res = await page.request.get("/admin/members/export", { maxRedirects: 0 });
    expect([307, 401]).toContain(res.status());
  });
});

test("public sign-up is disabled (no self-registration)", async () => {
  const { data, error } = await anon().auth.signUp({ email: `e2e-signup-${Date.now()}@example.com`, password: "some-password-123" });
  expect(error).not.toBeNull();
  expect(data.user).toBeNull();
});
