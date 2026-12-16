import type { ComponentProps, ReactNode } from "react";

export const controlClass =
  "block w-full min-h-12 bg-ink-2 border border-line px-4 text-[0.9375rem] text-ivory placeholder:text-faint " +
  "transition-colors duration-200 hover:border-line-strong focus:border-ivory focus:outline-none " +
  "aria-[invalid=true]:border-danger/70 disabled:opacity-50";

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
      <label htmlFor={id} className="label-caps mb-2.5 flex items-baseline gap-2 text-ivory">
        {label}
        {required && <span aria-hidden="true" className="text-mute">*</span>}
        {optional && <span className="text-[0.625rem] tracking-[0.14em] text-faint">Optional</span>}
      </label>
      {children}
      {hint && !error && <p id={`${id}-hint`} className="mt-2 text-[0.8125rem] text-mute">{hint}</p>}
      {error && (
        <p id={`${id}-error`} role="alert" className="mt-2 text-[0.8125rem] text-danger">
          {error}
        </p>
      )}
    </div>
  );
}

export function Input({ className = "", ...props }: ComponentProps<"input">) {
  return <input className={`${controlClass} ${className}`} {...props} />;
}

export function Textarea({ className = "", ...props }: ComponentProps<"textarea">) {
  return <textarea className={`${controlClass} py-3 leading-relaxed ${className}`} {...props} />;
}

export function Select({ className = "", ...props }: ComponentProps<"select">) {
  return <select className={`${controlClass} select-chevron appearance-none pr-10 ${className}`} {...props} />;
}

export function describedBy(id: string, error?: string, hint?: boolean) {
  if (error) return `${id}-error`;
  if (hint) return `${id}-hint`;
  return undefined;
}
