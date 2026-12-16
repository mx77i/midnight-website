import type { ReactNode } from "react";

export function PageHeader({ title, description, actions }: { title: string; description?: string; actions?: ReactNode }) {
  return (
    <div className="flex flex-col gap-6 md:flex-row md:items-end md:justify-between">
      <div>
        <p className="eyebrow">Admin dashboard</p>
        <h1 className="display mt-3 text-2xl sm:text-[1.75rem]">{title}</h1>
        {description && <p className="mt-2 text-sm text-mute">{description}</p>}
      </div>
      {actions}
    </div>
  );
}
