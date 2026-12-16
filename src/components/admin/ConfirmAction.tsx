"use client";
import { useActionState, useEffect, useId, useRef, useState, type ReactNode } from "react";
import type { ActionResult } from "@/app/admin/actions";
import { Button } from "@/components/ui/Button";
import { SubmitButton, ActionMessage } from "./ActionForm";
import { Textarea } from "@/components/ui/Field";

type Action = (prev: ActionResult | null, fd: FormData) => Promise<ActionResult>;

/**
 * A button that opens a confirmation dialog for a consequential action.
 * Optional textarea lets the admin attach a note or message.
 */
export function ConfirmAction({
  action,
  hidden,
  trigger,
  triggerVariant = "secondary",
  triggerSize = "sm",
  title,
  body,
  confirmLabel,
  confirmVariant = "primary",
  textarea,
  className = "",
  icon,
}: {
  action: Action;
  hidden: Record<string, string>;
  trigger: ReactNode;
  triggerVariant?: "primary" | "secondary" | "danger" | "ghost";
  triggerSize?: "sm" | "md";
  icon?: ReactNode;
  title: string;
  body?: ReactNode;
  confirmLabel: string;
  confirmVariant?: "primary" | "secondary" | "danger";
  textarea?: { name: string; label: string; required?: boolean; placeholder?: string };
  className?: string;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [state, formAction] = useActionState(action, null);
  const [open, setOpen] = useState(false);
  const titleId = useId();

  useEffect(() => {
    if (state?.ok) dialog.current?.close();
  }, [state]);

  return (
    <>
      <Button type="button" variant={triggerVariant} size={triggerSize} className={className}
        onClick={() => { setOpen(true); dialog.current?.showModal(); }}>
        {icon}
        {trigger}
      </Button>
      <dialog ref={dialog} data-kind="modal" aria-labelledby={titleId} onClose={() => setOpen(false)}
        onClick={(e) => { if (e.target === dialog.current) dialog.current?.close(); }}
        className="m-auto w-[min(30rem,calc(100vw-2rem))] max-h-[calc(100dvh-2rem)] overflow-y-auto rounded-[var(--radius-panel)] border border-line-strong bg-ink-2 p-0 text-ivory shadow-[0_24px_80px_rgb(0_0_0_/_0.6)]">
        {open && (
          <form action={formAction} className="p-6 sm:p-7">
            {Object.entries(hidden).map(([k, v]) => <input key={k} type="hidden" name={k} value={v} />)}
            <h2 id={titleId} className="title text-[1.25rem]">{title}</h2>
            {body && <div className="mt-3 text-body leading-relaxed text-mute">{body}</div>}
            {textarea && (
              <label className="mt-6 block">
                <span className="mb-2 block text-sm font-medium">{textarea.label}</span>
                <Textarea name={textarea.name} rows={4} required={textarea.required} placeholder={textarea.placeholder} maxLength={2000} />
              </label>
            )}
            <ActionMessage state={state && !state.ok ? state : null} className="mt-4" />
            <div className="mt-7 flex flex-col-reverse gap-2 border-t border-line pt-5 sm:flex-row sm:justify-end">
              <Button type="button" variant="ghost" onClick={() => dialog.current?.close()}>Cancel</Button>
              <SubmitButton label={confirmLabel} pendingLabel="Working…" variant={confirmVariant} />
            </div>
          </form>
        )}
      </dialog>
      {state?.ok && <span role="status" className="sr-only">{state.message}</span>}
    </>
  );
}
