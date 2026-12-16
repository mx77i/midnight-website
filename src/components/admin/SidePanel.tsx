"use client";
import { useId, useRef, type ReactNode } from "react";
import { Button } from "@/components/ui/Button";
import { CloseIcon } from "@/components/ui/Icons";

/** A right-hand side panel (native <dialog>, so focus is trapped and Escape closes it). */
export function SidePanel({ trigger, triggerIcon, title, description, children }: { trigger: string; triggerIcon?: ReactNode; title: string; description?: string; children: ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  return (
    <>
      <Button type="button" onClick={() => ref.current?.showModal()}>{triggerIcon}{trigger}</Button>
      <dialog
        ref={ref}
        data-kind="panel"
        aria-labelledby={titleId}
        onClick={(e) => { if (e.target === ref.current) ref.current?.close(); }}
        className="ml-auto mr-0 mt-0 h-dvh max-h-dvh w-full max-w-[34rem] overflow-hidden border-l border-line-strong bg-ink-2 p-0 text-ivory shadow-[0_0_80px_rgb(0_0_0_/_0.6)] sm:w-[34rem]"
      >
        <div className="flex h-full flex-col">
          <div className="flex items-start justify-between gap-4 border-b border-line px-5 py-5 sm:px-7">
            <div>
              <h2 id={titleId} className="title text-[1.25rem]">{title}</h2>
              {description && <p className="mt-1 text-sm text-mute">{description}</p>}
            </div>
            <button type="button" onClick={() => ref.current?.close()} aria-label="Close panel" className="-mr-2 -mt-1 inline-flex size-10 items-center justify-center rounded-[var(--radius-ctl)] text-mute hover:bg-ink-3 hover:text-ivory">
              <CloseIcon className="size-5" />
            </button>
          </div>
          <div className="flex-1 overflow-y-auto px-5 py-6 sm:px-7">{children}</div>
        </div>
      </dialog>
    </>
  );
}
