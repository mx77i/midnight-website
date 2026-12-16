"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { Logo } from "@/components/Logo";
import { CloseIcon, MenuIcon } from "@/components/ui/Icons";

const NAV = [
  { href: "/", label: "Home", match: "/" },
  { href: "/#about", label: "About" },
  { href: "/#events", label: "Events" },
  { href: "/apply", label: "Apply", match: "/apply" },
];

export function Header({ solid = false }: { solid?: boolean }) {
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

  return (
    <header
      className={`fixed inset-x-0 top-0 z-40 transition-[background-color,border-color] duration-500 ${
        opaque ? "border-b border-line/70 bg-ink/92 backdrop-blur-sm" : "border-b border-transparent bg-transparent"
      }`}
    >
      <a href="#main" className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:bg-ivory focus:px-4 focus:py-2 focus:text-ink">
        Skip to content
      </a>
      <div className="mx-auto flex h-18 max-w-[90rem] items-center justify-between px-5 sm:h-20 sm:px-8 lg:px-12">
        <Link href="/" aria-label="MIDNIGHT Automotive Club — home" className="-m-2 p-2" onClick={() => setOpen(false)}>
          <Logo priority />
        </Link>

        <nav aria-label="Main" className="hidden md:block">
          <ul className="flex items-center gap-10">
            {NAV.map((item) => {
              const active = item.match ? pathname === item.match : false;
              return (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    aria-current={active ? "page" : undefined}
                    className="group relative py-2 text-xs font-medium uppercase tracking-[0.2em] text-ivory/85 transition-colors hover:text-ivory aria-[current=page]:text-ivory"
                  >
                    {item.label}
                    <span
                      aria-hidden="true"
                      className={`absolute inset-x-0 -bottom-0.5 h-px origin-left bg-ivory transition-transform duration-500 ease-out ${
                        active ? "scale-x-100" : "scale-x-0 group-hover:scale-x-100"
                      }`}
                    />
                  </Link>
                </li>
              );
            })}
          </ul>
        </nav>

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

      <div
        id="mobile-menu"
        hidden={!open}
        className="h-[calc(100dvh-4.5rem)] border-t border-line bg-ink md:hidden"
      >
        <nav aria-label="Mobile" className="flex h-full flex-col justify-between px-5 pb-10 pt-6">
          <ul className="divide-y divide-line border-b border-line">
            {NAV.map((item) => (
              <li key={item.href}>
                <Link
                  href={item.href}
                  onClick={() => setOpen(false)}
                  className="flex items-center justify-between py-5 text-lg uppercase tracking-[0.18em]"
                >
                  {item.label}
                  <span aria-hidden="true" className="text-mute">→</span>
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
