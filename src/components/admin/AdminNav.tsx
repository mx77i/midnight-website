"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { Logo } from "@/components/Logo";
import { CloseIcon, MenuIcon } from "@/components/ui/Icons";
import { signOut } from "@/app/admin/actions";

const ITEMS = [
  { href: "/admin", label: "Applications", exact: true, alsoMatch: "/admin/applications" },
  { href: "/admin/members", label: "Members" },
  { href: "/admin/events", label: "Events" },
  { href: "/admin/partners", label: "Partners" },
  { href: "/admin/settings", label: "Settings" },
];

export function AdminNav({ pendingCount }: { pendingCount: number }) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  // Close the mobile menu after navigating (state adjusted during render, no effect needed).
  const [lastPath, setLastPath] = useState(pathname);
  if (lastPath !== pathname) {
    setLastPath(pathname);
    setOpen(false);
  }

  const isActive = (i: (typeof ITEMS)[number]) =>
    i.exact ? pathname === i.href || (i.alsoMatch ? pathname.startsWith(i.alsoMatch) : false) : pathname.startsWith(i.href);

  const links = (
    <ul className="space-y-1">
      {ITEMS.map((i) => {
        const active = isActive(i);
        return (
          <li key={i.href}>
            <Link href={i.href} aria-current={active ? "page" : undefined}
              className={`flex h-12 items-center justify-between px-4 text-xs font-medium uppercase tracking-[0.18em] transition-colors ${
                active ? "bg-ivory text-ink" : "text-ivory/80 hover:bg-ink-3 hover:text-ivory"
              }`}>
              {i.label}
              {i.label === "Applications" && pendingCount > 0 && (
                <span className={`min-w-6 px-1.5 text-center text-[0.6875rem] tabular-nums tracking-normal ${active ? "bg-ink text-ivory" : "bg-ink-3 text-ivory"}`}
                  aria-label={`${pendingCount} pending`}>{pendingCount}</span>
              )}
            </Link>
          </li>
        );
      })}
    </ul>
  );
  const logout = (
    <form action={signOut}>
      <button type="submit" className="flex h-12 w-full items-center px-4 text-xs font-medium uppercase tracking-[0.18em] text-mute transition-colors hover:text-ivory">
        Log out
      </button>
    </form>
  );

  return (
    <>
      {/* Desktop sidebar */}
      <aside className="sticky top-0 hidden h-dvh w-64 shrink-0 flex-col border-r border-line bg-ink px-4 py-8 lg:flex">
        <Link href="/admin" className="mb-12 block px-4"><Logo variant="full" className="w-32" /></Link>
        <nav aria-label="Admin" className="flex-1">{links}</nav>
        <div className="border-t border-line pt-4">{logout}</div>
      </aside>

      {/* Mobile top bar */}
      <div className="sticky top-0 z-30 border-b border-line bg-ink/95 backdrop-blur-sm lg:hidden">
        <div className="flex h-16 items-center justify-between px-4">
          <Link href="/admin" aria-label="Applications"><Logo variant="monogram" className="w-9" /></Link>
          <span className="text-[0.6875rem] uppercase tracking-[0.2em] text-mute">Admin</span>
          <button type="button" className="-mr-2 inline-flex size-11 items-center justify-center" aria-expanded={open} aria-controls="admin-mobile-nav"
            aria-label={open ? "Close menu" : "Open menu"} onClick={() => setOpen((o) => !o)}>
            {open ? <CloseIcon /> : <MenuIcon />}
          </button>
        </div>
        <nav id="admin-mobile-nav" aria-label="Admin" hidden={!open} className="border-t border-line px-3 py-3">
          {links}
          <div className="mt-2 border-t border-line pt-2">{logout}</div>
        </nav>
      </div>
    </>
  );
}
