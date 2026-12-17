"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { Logo } from "@/components/Logo";
import { CloseIcon, MenuIcon } from "@/components/ui/Icons";

export const NAV = [
  { href: "/about", label: "About" },
  { href: "/club", label: "The Club" },
  { href: "/events", label: "Events" },
  { href: "/gallery", label: "Gallery" },
];

/**
 * Site header. Transparent over a full-bleed hero (`overHero`), solid once scrolled or on pages
 * that start with content.
 */
export function Header({ overHero = false }: { overHero?: boolean }) {
  const pathname = usePathname();
  const [scrolled, setScrolled] = useState(false);
  const [open, setOpen] = useState(false);
  const menuButton = useRef<HTMLButtonElement>(null);

  // Close the menu after navigating (state adjusted during render, no effect needed).
  const [lastPath, setLastPath] = useState(pathname);
  if (lastPath !== pathname) {
    setLastPath(pathname);
    setOpen(false);
  }

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    if (!open) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setOpen(false);
        menuButton.current?.focus();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = prev;
      window.removeEventListener("keydown", onKey);
    };
  }, [open]);

  const solid = !overHero || scrolled || open;
  const onApply = pathname === "/apply";
  const isCurrent = (href: string) => pathname === href || pathname.startsWith(href + "/");

  return (
    <header
      data-solid={solid ? "" : undefined}
      className={`fixed inset-x-0 top-0 z-40 border-b transition-[background-color,border-color] duration-500 ${
        solid ? "border-line/70 bg-ink/90 backdrop-blur-md" : "border-transparent bg-transparent"
      }`}
    >
      <a href="#main" className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-50 focus:rounded-[var(--radius-ctl)] focus:bg-ivory focus:px-4 focus:py-2 focus:text-ink">
        Skip to content
      </a>
      <div className="mx-auto flex h-16 max-w-[96rem] items-center justify-between px-5 sm:h-[4.5rem] sm:px-8 lg:px-12">
        <Link href="/" aria-label="777 Car Club, home" className="-m-2 p-2">
          <Logo priority className="w-[5.5rem] sm:w-[6.5rem]" />
        </Link>

        <div className="hidden items-center gap-9 lg:flex">
          <nav aria-label="Main">
            <ul className="flex items-center gap-8">
              {NAV.map((item) => {
                const current = isCurrent(item.href);
                return (
                  <li key={item.href}>
                    <Link
                      href={item.href}
                      aria-current={current ? "page" : undefined}
                      className="group relative py-2 text-sm font-medium text-ivory/75 transition-colors hover:text-ivory aria-[current=page]:text-ivory"
                    >
                      {item.label}
                      <span
                        aria-hidden="true"
                        className={`absolute inset-x-0 -bottom-0.5 h-px origin-left bg-gold transition-transform duration-300 ease-out ${current ? "scale-x-100" : "scale-x-0 group-hover:scale-x-100"}`}
                      />
                    </Link>
                  </li>
                );
              })}
            </ul>
          </nav>
          <Link
            href="/apply"
            aria-current={onApply ? "page" : undefined}
            className="inline-flex h-10 items-center rounded-[var(--radius-ctl)] bg-ivory px-4 text-[0.75rem] font-semibold uppercase tracking-[0.08em] text-ink transition-colors hover:bg-ivory-hover"
          >
            Apply for membership
          </Link>
        </div>

        <button
          ref={menuButton}
          type="button"
          className="-mr-2 inline-flex size-11 items-center justify-center lg:hidden"
          aria-expanded={open}
          aria-controls="mobile-menu"
          aria-label={open ? "Close menu" : "Open menu"}
          onClick={() => setOpen((o) => !o)}
        >
          {open ? <CloseIcon /> : <MenuIcon />}
        </button>
      </div>

      <div id="mobile-menu" hidden={!open} className="mobile-menu h-[calc(100dvh-4rem)] overflow-y-auto border-t border-line bg-ink lg:hidden">
        <nav aria-label="Mobile" className="flex min-h-full flex-col justify-between gap-10 px-5 pb-10 pt-2 sm:px-8">
          <ul>
            {[{ href: "/", label: "Home" }, ...NAV].map((item) => (
              <li key={item.href} className="border-b border-line">
                <Link
                  href={item.href}
                  onClick={() => setOpen(false)}
                  aria-current={pathname === item.href ? "page" : undefined}
                  className="flex items-center justify-between py-5 text-[1.75rem] font-semibold tracking-[-0.03em] aria-[current=page]:text-gold"
                >
                  {item.label}
                </Link>
              </li>
            ))}
          </ul>
          <div className="space-y-5">
            <Link
              href="/apply"
              onClick={() => setOpen(false)}
              className="flex h-14 w-full items-center justify-center rounded-[var(--radius-ctl)] bg-ivory text-sm font-semibold uppercase tracking-[0.08em] text-ink"
            >
              Apply for membership
            </Link>
            <p className="text-sm text-faint">Dubai, United Arab Emirates</p>
          </div>
        </nav>
      </div>
    </header>
  );
}
