"use client";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/browser";
import { Field, FieldError, Input } from "@/components/ui/Field";
import { Button } from "@/components/ui/Button";

export function LoginForm() {
  const router = useRouter();
  const params = useSearchParams();
  const [step, setStep] = useState<"password" | "mfa">(params.get("step") === "mfa" ? "mfa" : "password");
  const [error, setError] = useState<string | null>(
    params.get("error") === "unauthorized" ? "This account does not have administrator access." : null,
  );
  const [busy, setBusy] = useState(false);
  const [factorId, setFactorId] = useState<string | null>(null);

  useEffect(() => {
    if (step !== "mfa") return;
    const supabase = createClient();
    supabase.auth.mfa.listFactors().then(({ data }) => {
      const f = data?.totp?.find((x) => x.status === "verified");
      if (f) setFactorId(f.id);
      else setStep("password");
    });
  }, [step]);

  async function finish() {
    router.replace("/admin");
    router.refresh();
  }

  async function onPassword(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (busy) return;
    setBusy(true);
    setError(null);
    const fd = new FormData(e.currentTarget);
    const supabase = createClient();
    const { error: signInError } = await supabase.auth.signInWithPassword({
      email: String(fd.get("email") ?? "").trim(),
      password: String(fd.get("password") ?? ""),
    });
    if (signInError) {
      setBusy(false);
      setError(signInError.status === 429 ? "Too many attempts. Please wait a few minutes." : "Incorrect email or password.");
      return;
    }
    const { data: aal } = await supabase.auth.mfa.getAuthenticatorAssuranceLevel();
    if (aal?.nextLevel === "aal2" && aal.currentLevel !== "aal2") {
      setBusy(false);
      setStep("mfa");
      return;
    }
    await finish();
  }

  async function onCode(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (busy || !factorId) return;
    setBusy(true);
    setError(null);
    const code = String(new FormData(e.currentTarget).get("code") ?? "").replace(/\s/g, "");
    const supabase = createClient();
    const { error: verifyError } = await supabase.auth.mfa.challengeAndVerify({ factorId, code });
    if (verifyError) {
      setBusy(false);
      setError("That code is not valid. Please try again.");
      return;
    }
    await finish();
  }

  if (step === "mfa") {
    return (
      <form onSubmit={onCode} className="mt-7 space-y-5" noValidate>
        <p className="text-center text-sm text-mute">Enter the 6-digit code from your authenticator app.</p>
        <Field id="code" label="Authentication code" required>
          <Input id="code" name="code" inputMode="numeric" autoComplete="one-time-code" pattern="[0-9 ]*" maxLength={7} autoFocus required className="text-center tracking-[0.4em]" />
        </Field>
        {error && <FieldError>{error}</FieldError>}
        <Button type="submit" className="w-full" disabled={busy || !factorId}>{busy && <span className="spinner" aria-hidden="true" />}{busy ? "Verifying…" : "Verify"}</Button>
      </form>
    );
  }

  return (
    <form onSubmit={onPassword} className="mt-7 space-y-5" noValidate>
      <Field id="email" label="Email" required>
        <Input id="email" name="email" type="email" autoComplete="username" required />
      </Field>
      <Field id="password" label="Password" required>
        <Input id="password" name="password" type="password" autoComplete="current-password" required />
      </Field>
      {error && <FieldError>{error}</FieldError>}
      <Button type="submit" className="w-full" disabled={busy}>{busy && <span className="spinner" aria-hidden="true" />}{busy ? "Signing in…" : "Sign in"}</Button>
    </form>
  );
}
