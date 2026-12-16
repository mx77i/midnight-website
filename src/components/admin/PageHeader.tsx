import type { ReactNode } from "react";

export function PageHeader({ title, description, actions, meta, back }: { title: ReactNode; description?: ReactNode; actions?: ReactNode; meta?: ReactNode; back?: ReactNode }) {
  return (
    <header className="flex flex-col gap-5 border-b border-line pb-7 md:flex-row md:items-end md:justify-between">
      <div className="min-w-0">
        {back && <div className="mb-5">{back}</div>}
        <h1 className="title text-[1.75rem] sm:text-[2rem]">{title}</h1>
        {description && <p className="mt-2 max-w-xl text-body leading-relaxed text-mute">{description}</p>}
        {meta && <div className="mt-4 flex flex-wrap items-center gap-3">{meta}</div>}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2 md:justify-end">{actions}</div>}
    </header>
  );
}
