import Image from "next/image";

/**
 * Approved MIDNIGHT marks, used exactly as supplied (raster). Transparent PNGs were produced
 * from the supplied artwork without altering the drawing. Replace with vector masters when available.
 *
 * - "lockup": the approved monogram and the approved wordmark placed side by side (header use).
 * - "full": the approved stacked logo.
 * - "monogram": the approved M monogram.
 */
export function Logo({
  variant = "lockup",
  className = "",
  priority = false,
}: {
  variant?: "lockup" | "full" | "monogram";
  className?: string;
  priority?: boolean;
}) {
  if (variant === "full") {
    return (
      <Image src="/brand/logo-full.png" alt="MIDNIGHT Automotive Club" width={1086} height={574} className={`h-auto ${className}`} priority={priority} />
    );
  }
  if (variant === "monogram") {
    return <Image src="/brand/logo-monogram.png" alt="MIDNIGHT" width={639} height={582} className={`h-auto ${className}`} priority={priority} />;
  }
  return (
    <span className={`inline-flex items-center gap-3 ${className}`}>
      <Image src="/brand/logo-monogram.png" alt="" width={639} height={582} className="h-10 w-auto sm:h-12" priority={priority} />
      <Image src="/brand/logo-wordmark.png" alt="MIDNIGHT Automotive Club" width={1078} height={152} className="h-[21px] w-auto sm:h-[27px]" priority={priority} />
    </span>
  );
}
