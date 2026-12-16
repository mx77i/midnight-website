"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/browser";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Field";

type Factor = { id: string; friendly_name?: string; status: string; created_at: string };

export function MfaSetup() {
  const router = useRouter();
  const [factors, setFactors] = useState<Factor[] | null>(null);
  const [enrolling, setEnrolling] = useState<{ id: string; qr: string; secret: string } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function load() {
    const { data } = await createClient().auth.mfa.listFactors();
    setFactors((data?.totp ?? []) as Factor[]);
  }
  useEffect(() => {
    let cancelled = false;
    createClient().auth.mfa.listFactors().then(({ data }) => {
      if (!cancelled) setFactors((data?.totp ?? []) as Factor[]);
    });
    return () => { cancelled = true; };
  }, []);

  async function start() {
    setError(null);
    setBusy(true);
    const supabase = createClient();
    // Clean up any half-finished enrolment first.
    const { data: all } = await supabase.auth.mfa.listFactors();
    for (const f of all?.all ?? []) if (f.status === "unverified") await supabase.auth.mfa.unenroll({ factorId: f.id });
    const { data, error: e } = await supabase.auth.mfa.enroll({ factorType: "totp", friendlyName: `Authenticator ${new Date().toISOString().slice(0, 10)}` });
    setBusy(false);
    if (e || !data) return setError("Could not start set-up. Please try again.");
    setEnrolling({ id: data.id, qr: data.totp.qr_code, secret: data.totp.secret });
  }

  async function verify(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!enrolling) return;
    setBusy(true);
    setError(null);
    const code = String(new FormData(e.currentTarget).get("code") ?? "").replace(/\s/g, "");
    const { error: ve } = await createClient().auth.mfa.challengeAndVerify({ factorId: enrolling.id, code });
    setBusy(false);
    if (ve) return setError("That code is not valid. Check the time on your phone and try again.");
    setEnrolling(null);
    await load();
    router.refresh();
  }

  async function remove(id: string) {
    if (!confirm("Remove two-factor authentication? Your account will be protected by password only.")) return;
    const { error: re } = await createClient().auth.mfa.unenroll({ factorId: id });
    if (re) return setError("Could not remove. Sign out and back in with your code, then try again.");
    await load();
    router.refresh();
  }

  const verified = factors?.filter((f) => f.status === "verified") ?? [];

  return (
    <div className="space-y-5">
      {factors === null ? <p className="text-sm text-mute">Loading…</p> : verified.length ? (
        <ul className="space-y-2">
          {verified.map((f) => (
            <li key={f.id} className="flex items-center justify-between gap-4 rounded-[var(--radius-ctl)] border border-line bg-ink px-4 py-3 text-sm">
              <span className="flex items-center gap-2.5"><span aria-hidden="true" className="size-2 rounded-full bg-ivory" />Two-factor is on <span className="text-mute">({f.friendly_name ?? "Authenticator app"})</span></span>
              <Button type="button" variant="quiet" size="sm" onClick={() => remove(f.id)}>Remove</Button>
            </li>
          ))}
        </ul>
      ) : !enrolling ? (
        <div className="space-y-4">
          <p className="text-sm text-mute">Strongly recommended. You will enter a 6-digit code from an authenticator app (e.g. Google Authenticator, 1Password) when signing in.</p>
          <Button type="button" onClick={start} disabled={busy}>{busy ? "Starting…" : "Set up two-factor"}</Button>
        </div>
      ) : null}
      {enrolling && (
        <form onSubmit={verify} className="space-y-5 rounded-[var(--radius-ctl)] border border-line bg-ink p-5">
          <p className="text-sm">Scan this QR code with your authenticator app, then enter the 6-digit code.</p>
          {/* eslint-disable-next-line @next/next/no-img-element -- data URI QR from Supabase */}
          <img src={enrolling.qr} alt="QR code for your authenticator app" className="size-44 rounded-[var(--radius-ctl)] bg-white p-2" />
          <p className="break-all text-xs text-mute">Can&apos;t scan? Enter this key: <span className="text-ivory">{enrolling.secret}</span></p>
          <label className="block"><span className="mb-2 block text-sm font-medium">Code</span>
            <Input name="code" inputMode="numeric" autoComplete="one-time-code" maxLength={7} required className="max-w-40 tracking-[0.3em]" /></label>
          <div className="flex gap-3"><Button type="submit" disabled={busy}>{busy ? "Verifying…" : "Turn on"}</Button>
            <Button type="button" variant="ghost" onClick={() => setEnrolling(null)}>Cancel</Button></div>
        </form>
      )}
      {error && <p role="alert" className="text-sm text-danger">{error}</p>}
    </div>
  );
}
