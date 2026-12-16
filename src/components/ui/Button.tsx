import Link from "next/link";
import type { ComponentProps, ReactNode } from "react";

type Variant = "primary" | "secondary" | "ghost" | "danger";
type Size = "md" | "lg" | "sm";

const variants: Record<Variant, string> = {
  primary:
    "bg-ivory text-ink border border-ivory hover:bg-[#e7e2d9] hover:border-[#e7e2d9] disabled:bg-ivory/40 disabled:border-transparent",
  secondary:
    "bg-transparent text-ivory border border-line-strong hover:border-ivory disabled:text-mute disabled:border-line",
  ghost: "bg-transparent text-ivory border border-transparent hover:border-line",
  danger: "bg-transparent text-ivory border border-line-strong hover:border-danger hover:text-danger",
};
const sizes: Record<Size, string> = {
  sm: "h-9 px-4 text-[0.6875rem]",
  md: "h-12 px-6 text-xs",
  lg: "h-14 px-8 text-xs",
};

export function buttonClass(variant: Variant = "primary", size: Size = "md", extra = "") {
  return [
    "group inline-flex select-none items-center justify-center gap-3 font-medium uppercase tracking-[0.18em]",
    "transition-colors duration-300 ease-out disabled:cursor-not-allowed",
    variants[variant],
    sizes[size],
    extra,
  ].join(" ");
}

export function Button({
  variant = "primary",
  size = "md",
  className = "",
  ...props
}: ComponentProps<"button"> & { variant?: Variant; size?: Size }) {
  return <button className={buttonClass(variant, size, className)} {...props} />;
}

export function ButtonLink({
  href,
  variant = "primary",
  size = "md",
  className = "",
  children,
  ...props
}: Omit<ComponentProps<typeof Link>, "className"> & { variant?: Variant; size?: Size; className?: string; children: ReactNode }) {
  return (
    <Link href={href} className={buttonClass(variant, size, className)} {...props}>
      {children}
    </Link>
  );
}
