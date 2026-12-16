import Link from "next/link";
import type { ComponentProps, ReactNode } from "react";

type Variant = "primary" | "secondary" | "ghost" | "danger" | "quiet";
type Size = "sm" | "md" | "lg";

const variants: Record<Variant, string> = {
  primary:
    "bg-ivory text-ink border border-ivory hover:bg-ivory-hover hover:border-ivory-hover active:bg-ivory-press disabled:bg-ivory/40 disabled:border-transparent",
  secondary:
    "bg-ink-2 text-ivory border border-line-strong hover:border-line-hover hover:bg-ink-3 disabled:text-mute disabled:border-line",
  ghost: "bg-transparent text-ivory border border-transparent hover:bg-ink-3",
  quiet: "bg-transparent text-mute border border-transparent hover:text-ivory hover:bg-ink-3",
  danger: "bg-transparent text-danger border border-danger/35 hover:border-danger/70 hover:bg-danger/[0.06]",
};
const sizes: Record<Size, string> = {
  sm: "h-9 px-3.5 text-small gap-2",
  md: "h-11 px-5 text-sm gap-2.5",
  lg: "h-14 px-7 text-sm gap-3",
};
/** Brand buttons (public site): small tracked capitals, the only uppercase on the site. Admin buttons: sentence case. */
const brand = "uppercase tracking-[0.1em] text-small";

export function buttonClass(variant: Variant = "primary", size: Size = "md", extra = "", isBrand = false) {
  return [
    "group inline-flex select-none items-center justify-center whitespace-nowrap rounded-[var(--radius-ctl)] font-medium",
    "transition-[background-color,border-color,color,transform] duration-200 ease-out active:translate-y-px disabled:cursor-not-allowed disabled:active:translate-y-0",
    variants[variant],
    sizes[size],
    isBrand ? brand : "",
    extra,
  ].join(" ");
}

export function Button({
  variant = "primary",
  size = "md",
  brand: isBrand = false,
  className = "",
  ...props
}: ComponentProps<"button"> & { variant?: Variant; size?: Size; brand?: boolean }) {
  return <button className={buttonClass(variant, size, className, isBrand)} {...props} />;
}

export function ButtonLink({
  href,
  variant = "primary",
  size = "md",
  brand: isBrand = false,
  className = "",
  children,
  ...props
}: Omit<ComponentProps<typeof Link>, "className"> & { variant?: Variant; size?: Size; brand?: boolean; className?: string; children: ReactNode }) {
  return (
    <Link href={href} className={buttonClass(variant, size, className, isBrand)} {...props}>
      {children}
    </Link>
  );
}
