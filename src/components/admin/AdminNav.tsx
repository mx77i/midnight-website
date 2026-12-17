"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState, type ComponentType } from "react";
import { Logo } from "@/components/Logo";
import { CalendarIcon, ChartIcon, CloseIcon, ExternalIcon, HandshakeIcon, DashboardIcon, ImageIcon, InboxIcon, LogoutIcon, MenuIcon, SettingsIcon, UsersIcon } from "@/components/ui/Icons";
import { signOut } from "@/app/admin/actions";

const ITEMS: { href: string; label: string; icon: ComponentType<{ className?: string }>; exact?: boolean }[] = [
  { href: "/admin", label: "Dashboard", icon: DashboardIcon, exact: true },
  { href: "/admin/stats", label: "Stats", icon: ChartIcon },
  { href: "/admin/applications", label: "Applications", icon: InboxIcon },
  { href: "/admin/members", label: "Members", icon: UsersIcon },
  { href: "/admin/events", label: "Events", icon: CalendarIcon },
  { href: "/admin/gallery", label: "Gallery", icon: ImageIcon },
  { href: "/admin/partners", label: "Partners", icon: HandshakeIcon },
  { href: "/admin/settings", label: "Settings", icon: SettingsIcon },
];

export function AdminNav({ pendingCount, email }: { pendingCount: number; email?: string }) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  // Close the mobile menu after navigating (state adjusted during render, no effect needed).
  const [lastPath, setLastPath] = useState(pathname);
  if (lastPath !== pathname) {
    setLastPath(pathname);
    setOpen(false);
  }
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  const isActive = (i: (typeof ITEMS)[number]) =>
    i.exact ? pathname === i.href : pathname.startsWith(i.href);

  const links = (
    <ul className="space-y-0.5">
      {ITEMS.map((i) => {
        const active = isActive(i);
        const Icon = i.icon;
        return (
          <li key={i.href}>
            <Link
              href={i.href}
              aria-current={active ? "page" : undefined}
              className={`group relative flex h-10 items-center gap-3 rounded-[var(--radius-ctl)] px-3 text-sm font-medium transition-colors duration-150 ${
                active ? "bg-ink-3 text-ivory" : "text-mute hover:bg-ink-2 hover:text-ivory"
              }`}
            >
              {active && <span aria-hidden="true" className="absolute -left-3 top-2 bottom-2 w-[2px] rounded-full bg-gold" />}
              <Icon className={`size-[18px] ${active ? "text-ivory" : "text-faint group-hover:text-ivory"}`} />
              <span className="flex-1">{i.label}</span>
              {i.label === "Applications" && pendingCount > 0 && (
                <span
                  className={`min-w-6 rounded-full px-1.5 py-0.5 text-center text-[0.6875rem] font-semibold tabular-nums ${active ? "bg-ivory text-ink" : "bg-ink-4 text-ivory"}`}
                  aria-label={`${pendingCount} pending`}
                >
                  {pendingCount}
                </span>
              )}
            </Link>
          </li>
        );
      })}
    </ul>
  );
  const footer = (
    <div className="space-y-0.5">
      <a href="/" target="_blank" rel="noopener noreferrer" className="flex h-10 items-center gap-3 rounded-[var(--radius-ctl)] px-3 text-sm font-medium text-mute transition-colors hover:bg-ink-2 hover:text-ivory">
        <ExternalIcon className="size-[18px] text-faint" /> View website
      </a>
      <form action={signOut}>
        <button type="submit" className="flex h-10 w-full items-center gap-3 rounded-[var(--radius-ctl)] px-3 text-sm font-medium text-mute transition-colors hover:bg-ink-2 hover:text-ivory">
          <LogoutIcon className="size-[18px] text-faint" /> Log out
        </button>
      </form>
      {email && <p className="truncate px-3 pt-3 text-xs text-faint" title={email}>{email}</p>}
    </div>
  );

  return (
    <>
      {/* Desktop sidebar */}
      <aside className="sticky top-0 hidden h-dvh w-60 shrink-0 flex-col border-r border-line bg-ink px-6 pb-6 pt-7 lg:flex">
        <Link href="/admin" aria-label="777 Car Club admin, dashboard" className="mb-2 flex items-center">
          <Logo className="w-24" />
        </Link>
        <p className="mb-9 text-small text-mute">Club administration</p>
        <p className="meta mb-2 px-3 text-[0.6875rem] text-faint">Manage</p>
        <nav aria-label="Admin" className="flex-1">{links}</nav>
        <div className="border-t border-line pt-4">{footer}</div>
      </aside>

      {/* Mobile and tablet top bar */}
      <div className="sticky top-0 z-30 border-b border-line bg-ink/90 backdrop-blur-md lg:hidden">
        <div className="flex h-14 items-center justify-between px-4 sm:px-6">
          <Link href="/admin" aria-label="777 Car Club admin, dashboard" className="flex items-center gap-3">
            <Logo className="w-14" />
            <span className="text-sm font-medium text-mute">Admin</span>
          </Link>
          <button type="button" className="-mr-2 inline-flex size-11 items-center justify-center rounded-[var(--radius-ctl)]" aria-expanded={open} aria-controls="admin-mobile-nav"
            aria-label={open ? "Close menu" : "Open menu"} onClick={() => setOpen((o) => !o)}>
            {open ? <CloseIcon className="size-5" /> : <MenuIcon className="size-5" />}
            {!open && pendingCount > 0 && <span aria-hidden="true" className="absolute mr-[-14px] mt-[-14px] size-2 rounded-full bg-ivory" />}
          </button>
        </div>
        <nav id="admin-mobile-nav" aria-label="Admin" hidden={!open} className="max-h-[calc(100dvh-3.5rem)] overflow-y-auto border-t border-line px-6 py-4 sm:px-8">
          {links}
          <div className="mt-3 border-t border-line pt-3">{footer}</div>
        </nav>
      </div>
    </>
  );
}
