import { expect, test } from "@playwright/test";
import { createHmac } from "node:crypto";
import { anon, service } from "./helpers";

function base32(s: string) {
  const a = "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567";
  let bits = "";
  for (const c of s.replace(/=+$/, "").toUpperCase()) bits += a.indexOf(c).toString(2).padStart(5, "0");
  const out = [];
  for (let i = 0; i + 8 <= bits.length; i += 8) out.push(parseInt(bits.slice(i, i + 8), 2));
  return Buffer.from(out);
}
function totp(secret: string) {
  const counter = Buffer.alloc(8);
  counter.writeBigUInt64BE(BigInt(Math.floor(Date.now() / 30000)));
  const h = createHmac("sha1", base32(secret)).update(counter).digest();
  const o = h[h.length - 1] & 0xf;
  return String((h.readUInt32BE(o) & 0x7fffffff) % 1_000_000).padStart(6, "0");
}

test("an admin with two-factor enabled has no data access until the code is verified", async () => {
  const db = service();
  const email = `e2e-mfa-${Date.now()}@example.com`;
  const password = "mfa-admin-password-123";
  const { data: u } = await db.auth.admin.createUser({ email, password, email_confirm: true });
  await db.from("admins").insert({ user_id: u.user!.id });
  try {
    const c1 = anon();
    await c1.auth.signInWithPassword({ email, password });
    expect((await c1.rpc("is_admin")).data).toBe(true); // no factor yet
    const { data: enrolled } = await c1.auth.mfa.enroll({ factorType: "totp" });
    const { error: vErr } = await c1.auth.mfa.challengeAndVerify({ factorId: enrolled!.id, code: totp(enrolled!.totp.secret) });
    expect(vErr).toBeNull();

    // Fresh password-only session (AAL1): blocked by the database.
    const c2 = anon();
    await c2.auth.signInWithPassword({ email, password });
    expect((await c2.rpc("is_admin")).data).toBe(false);
    const { data: rows } = await c2.from("applications").select("id").limit(1);
    expect(rows ?? []).toHaveLength(0);

    // After the code: AAL2, access granted.
    const { error } = await c2.auth.mfa.challengeAndVerify({ factorId: enrolled!.id, code: totp(enrolled!.totp.secret) });
    expect(error).toBeNull();
    expect((await c2.rpc("is_admin")).data).toBe(true);
  } finally {
    await db.auth.admin.deleteUser(u.user!.id);
  }
});
