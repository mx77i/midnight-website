import type { ComponentProps, ReactNode } from "react";

export const controlClass =
  "block w-full min-h-12 rounded-[var(--radius-ctl)] bg-ink-2 border border-line px-4 text-body text-ivory placeholder:text-faint " +
  "transition-[border-color,background-color,box-shadow] duration-200 hover:border-line-strong " +
  "focus:border-ivory/70 focus:bg-ink-3 focus:outline-none focus:shadow-[0_0_0_3px_rgb(244_240_233_/_0.08)] " +
  "aria-[invalid=true]:border-danger/70 disabled:cursor-not-allowed disabled:opacity-50";

/** Compact control for admin toolbars. */
export const controlClassSm =
  "block w-full h-10 rounded-[var(--radius-ctl)] bg-ink-2 border border-line px-3.5 text-sm text-ivory placeholder:text-faint " +
  "transition-[border-color,box-shadow] duration-200 hover:border-line-strong focus:border-ivory/70 focus:outline-none focus:shadow-[0_0_0_3px_rgb(244_240_233_/_0.08)]";

export function Field({
  id,
  label,
  required,
  optional,
  hint,
  error,
  children,
  className = "",
}: {
  id: string;
  label: string;
  required?: boolean;
  optional?: boolean;
  hint?: ReactNode;
  error?: string;
  children: ReactNode;
  className?: string;
}) {
  return (
    <div className={className}>
      <label htmlFor={id} className="mb-2 flex items-baseline justify-between gap-3 text-sm font-medium text-ivory">
        <span>
          {label}
          {required && <span aria-hidden="true" className="ml-0.5 text-mute">*</span>}
        </span>
        {optional && <span className="text-xs font-normal text-faint">Optional</span>}
      </label>
      {children}
      {hint && !error && <p id={`${id}-hint`} className="mt-2 text-small leading-snug text-mute">{hint}</p>}
      {error && <FieldError id={`${id}-error`}>{error}</FieldError>}
    </div>
  );
}

export function FieldError({ id, children, className = "" }: { id?: string; children: ReactNode; className?: string }) {
  return (
    <p id={id} role="alert" className={`mt-2 flex items-start gap-2 text-small leading-snug text-danger ${className}`}>
      <svg viewBox="0 0 16 16" width={14} height={14} className="mt-[1px] shrink-0" fill="none" stroke="currentColor" strokeWidth={1.4} aria-hidden="true">
        <circle cx="8" cy="8" r="6.25" /><path d="M8 4.75v3.75M8 10.9v.1" strokeLinecap="round" />
      </svg>
      <span>{children}</span>
    </p>
  );
}

export function Input({ className = "", ...props }: ComponentProps<"input">) {
  return <input className={`${controlClass} ${className}`} {...props} />;
}

export function Textarea({ className = "", ...props }: ComponentProps<"textarea">) {
  return <textarea className={`${controlClass} py-3 leading-relaxed ${className}`} {...props} />;
}

export function Select({ className = "", ...props }: ComponentProps<"select">) {
  return <select className={`${controlClass} select-chevron cursor-pointer appearance-none pr-10 ${className}`} {...props} />;
}

/** Accessible on/off switch built on a native checkbox (submits "on" like before). */
export function Switch({ name, id, defaultChecked, disabled, describedBy: db }: { name: string; id: string; defaultChecked?: boolean; disabled?: boolean; describedBy?: string }) {
  return (
    <span className="relative inline-flex shrink-0">
      <input
        id={id}
        name={name}
        type="checkbox"
        role="switch"
        defaultChecked={defaultChecked}
        disabled={disabled}
        aria-describedby={db}
        className="peer h-6 w-10 cursor-pointer appearance-none rounded-full border border-line-strong bg-ink-3 transition-colors duration-200 checked:border-ivory checked:bg-ivory disabled:cursor-not-allowed disabled:opacity-40"
      />
      <span
        aria-hidden="true"
        className="pointer-events-none absolute left-[3px] top-[3px] size-[18px] rounded-full bg-mute transition-[transform,background-color] duration-200 ease-out peer-checked:translate-x-4 peer-checked:bg-ink peer-disabled:opacity-60"
      />
    </span>
  );
}

export function describedBy(id: string, error?: string, hint?: boolean) {
  if (error) return `${id}-error`;
  if (hint) return `${id}-hint`;
  return undefined;
}
