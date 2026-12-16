"use client";
import { useActionState, useEffect, useRef, type ReactNode } from "react";
import { useFormStatus } from "react-dom";
import type { ActionResult } from "@/app/admin/actions";
import { Button } from "@/components/ui/Button";

type Action = (prev: ActionResult | null, fd: FormData) => Promise<ActionResult>;

export function ActionForm({
  action,
  children,
  className = "",
  submitLabel,
  pendingLabel = "Saving…",
  resetOnSuccess = false,
}: {
  action: Action;
  children: ReactNode;
  className?: string;
  submitLabel?: string;
  pendingLabel?: string;
  resetOnSuccess?: boolean;
}) {
  const [state, formAction] = useActionState(action, null);
  const ref = useRef<HTMLFormElement>(null);
  useEffect(() => {
    if (state?.ok && resetOnSuccess) ref.current?.reset();
  }, [state, resetOnSuccess]);
  return (
    <form ref={ref} action={formAction} className={className}>
      {children}
      {submitLabel && (
        <div className="mt-8 flex flex-wrap items-center gap-4">
          <SubmitButton label={submitLabel} pendingLabel={pendingLabel} />
          <ActionMessage state={state} />
        </div>
      )}
      {!submitLabel && <ActionMessage state={state} className="mt-4" />}
    </form>
  );
}

export function SubmitButton({ label, pendingLabel = "Saving…", variant = "primary", className = "" }: { label: string; pendingLabel?: string; variant?: "primary" | "secondary" | "danger"; className?: string }) {
  const { pending } = useFormStatus();
  return (
    <Button type="submit" variant={variant} disabled={pending} className={className}>
      {pending ? pendingLabel : label}
    </Button>
  );
}

export function ActionMessage({ state, className = "" }: { state: ActionResult | null; className?: string }) {
  if (!state) return null;
  return (
    <p role={state.ok ? "status" : "alert"} className={`text-sm ${state.ok ? "text-mute" : "text-danger"} ${className}`}>
      {state.ok ? state.message : state.error}
    </p>
  );
}
