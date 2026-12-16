import Link from "next/link";
import type { ReactNode } from "react";
import { ArrowLeft } from "@/components/ui/Icons";

/** Shared admin building blocks: one radius, one surface scale, one type scale. */

export function Panel({ children, className = "", as: Tag = "section", ...rest }: { children: ReactNode; className?: string; as?: "section" | "div" | "aside" } & Record<string, unknown>) {
  return (
    <Tag className={`rounded-[var(--radius-panel)] border border-line bg-ink-2 ${className}`} {...rest}>
      {children}
    </Tag>
  );
}

export function PanelHeader({ title, description, action, id }: { title: string; description?: ReactNode; action?: ReactNode; id?: string }) {
  return (
    <div className="flex flex-wrap items-start justify-between gap-4 border-b border-line px-5 py-4 sm:px-6">
      <div className="min-w-0">
        <h2 id={id} className="text-body font-semibold text-ivory">{title}</h2>
        {description && <p className="mt-1 text-small leading-snug text-mute">{description}</p>}
      </div>
      {action}
    </div>
  );
}

export function EmptyState({ icon, title, body, action }: { icon?: ReactNode; title: string; body?: ReactNode; action?: ReactNode }) {
  return (
    <div className="flex flex-col items-center px-6 py-14 text-center sm:py-16">
      {icon && <span className="flex size-11 items-center justify-center rounded-[var(--radius-panel)] border border-line bg-ink-3 text-mute">{icon}</span>}
      <p className="mt-5 text-body font-medium text-ivory">{title}</p>
      {body && <p className="mt-1.5 max-w-sm text-sm leading-relaxed text-mute">{body}</p>}
      {action && <div className="mt-6">{action}</div>}
    </div>
  );
}

export function BackLink({ href, children }: { href: string; children: ReactNode }) {
  return (
    <Link href={href} className="group inline-flex items-center gap-2 text-sm text-mute transition-colors hover:text-ivory">
      <ArrowLeft className="size-4 transition-transform duration-200 group-hover:-translate-x-0.5" /> {children}
    </Link>
  );
}

/** Link-based segmented filter (works without JS; state lives in the URL). */
export function Segmented({ label, items }: { label: string; items: { href: string; label: string; count?: number; active: boolean }[] }) {
  return (
    <nav aria-label={label} className="no-scrollbar -mx-4 overflow-x-auto px-4 sm:mx-0 sm:px-0">
      <ul className="inline-flex gap-1 rounded-[calc(var(--radius-ctl)+3px)] border border-line bg-ink-2 p-[3px]">
        {items.map((t) => (
          <li key={t.label}>
            <Link
              href={t.href}
              aria-current={t.active ? "page" : undefined}
              className={`inline-flex h-8 items-center gap-1.5 whitespace-nowrap rounded-[var(--radius-ctl)] px-3 text-small font-medium transition-colors duration-150 ${
                t.active ? "bg-ink-4 text-ivory shadow-[inset_0_0_0_1px_var(--color-line-strong)]" : "text-mute hover:text-ivory"
              }`}
            >
              {t.label}
              {t.count !== undefined && <span className={`tabular-nums ${t.active ? "text-mute" : "text-faint"}`}>{t.count}</span>}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}

export function Thumb({ src, className = "" }: { src: string | null; className?: string }) {
  if (!src) {
    return <span aria-hidden="true" className={`block shrink-0 rounded-[var(--radius-ctl)] bg-ink-3 ${className}`} />;
  }
  // eslint-disable-next-line @next/next/no-img-element -- private signed URL, must not pass through the image optimiser
  return <img src={src} alt="" loading="lazy" referrerPolicy="no-referrer" className={`block shrink-0 rounded-[var(--radius-ctl)] bg-ink-3 object-cover ${className}`} />;
}

export function DefinitionRows({ rows }: { rows: [string, ReactNode][] }) {
  return (
    <dl className="divide-y divide-line">
      {rows.map(([k, v]) => (
        <div key={k} className="grid gap-1 px-5 py-3.5 text-[0.9375rem] sm:grid-cols-[8rem_1fr] sm:gap-4 sm:px-6">
          <dt className="text-mute">{k}</dt>
          <dd className="min-w-0 break-words text-ivory">{v}</dd>
        </div>
      ))}
    </dl>
  );
}
