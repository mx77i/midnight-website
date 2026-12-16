"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { Logo } from "@/components/Logo";
import { CloseIcon, MenuIcon } from "@/components/ui/Icons";

const NAV = [
  { href: "/#about", label: "About" },
  { href: "/#drives", label: "Club" },
  { href: "/#events", label: "Events" },
  { href: "/#gallery", label: "Gallery" },
];

export function Header({ solid = false, overlay = false }: { solid?: boolean; overlay?: boolean }) {
  const pathname = usePathname();
  const [scrolled, setScrolled] = useState(false);
  const [open, setOpen] = useState(false);
  const menuButton = useRef<HTMLButtonElement>(null);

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

  const opaque = solid || scrolled || open;
  const onApply = pathname === "/apply";

  return (
    <header
      className={`${overlay ? "absolute" : "fixed"} inset-x-0 top-0 z-40 transition-[background-color,border-color,backdrop-filter] duration-500 ${
        opaque && !overlay ? "border-b border-line/60 bg-ink/85 backdrop-blur-md" : "border-b border-transparent bg-transparent"
      }`}
    >
      <a href="#main" className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-50 focus:rounded-[var(--radius-ctl)] focus:bg-ivory focus:px-4 focus:py-2 focus:text-ink">
        Skip to content
      </a>
      <div className="mx-auto flex h-16 max-w-[96rem] items-center justify-between px-5 sm:h-20 sm:px-8 lg:px-12">
        <Link href="/" aria-label="MIDNIGHT Automotive Club — home" className="-m-2 p-2" onClick={() => setOpen(false)}>
          <Logo priority />
        </Link>

        <div className="hidden items-center gap-10 md:flex">
          <nav aria-label="Main">
            <ul className="flex items-center gap-8">
              {NAV.map((item) => (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    className="group relative py-2 text-[0.75rem] font-medium uppercase tracking-[0.12em] text-ivory/75 transition-colors [font-stretch:112%] hover:text-ivory"
                  >
                    {item.label}
                    <span aria-hidden="true" className="absolute inset-x-0 bottom-0.5 h-px origin-left scale-x-0 bg-ivory transition-transform duration-300 ease-out group-hover:scale-x-100" />
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
          <Link
            href="/apply"
            aria-current={onApply ? "page" : undefined}
            className="inline-flex h-9 items-center rounded-[var(--radius-ctl)] border border-ivory/35 px-4 text-[0.75rem] font-medium uppercase tracking-[0.12em] text-ivory transition-colors [font-stretch:112%] hover:border-ivory hover:bg-ivory hover:text-ink aria-[current=page]:border-ivory"
          >
            Apply
          </Link>
        </div>

        <button
          ref={menuButton}
          type="button"
          className="-mr-2 inline-flex size-11 items-center justify-center md:hidden"
          aria-expanded={open}
          aria-controls="mobile-menu"
          aria-label={open ? "Close menu" : "Open menu"}
          onClick={() => setOpen((o) => !o)}
        >
          {open ? <CloseIcon /> : <MenuIcon />}
        </button>
      </div>

      <div id="mobile-menu" hidden={!open} className="h-[calc(100dvh-4rem)] border-t border-line bg-ink md:hidden">
        <nav aria-label="Mobile" className="flex h-full flex-col justify-between px-5 pb-10 pt-4">
          <ul className="border-b border-line">
            {[...NAV, { href: "/apply", label: "Apply" }].map((item, i) => (
              <li key={item.href} className="border-t border-line first:border-t-0">
                <Link
                  href={item.href}
                  onClick={() => setOpen(false)}
                  className="flex items-baseline gap-5 py-5"
                >
                  <span aria-hidden="true" className="w-6 text-xs tabular-nums text-faint">{String(i + 1).padStart(2, "0")}</span>
                  <span className="display text-[1.75rem]">{item.label}</span>
                </Link>
              </li>
            ))}
          </ul>
          <p className="text-sm text-mute">Dubai, United Arab Emirates</p>
        </nav>
      </div>
    </header>
  );
}
