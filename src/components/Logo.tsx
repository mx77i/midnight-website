import Image from "next/image";

/**
 * Official 777 Car Club artwork (supplied file: 777_Car_Club.png, master kept in /brand-masters).
 * The supplied raster was converted to a transparent ivory version without redrawing anything:
 *  - "full":  the complete lockup (777 with orbit + "Private Automotive Circle"), footer and large use
 *  - "mark":  the same artwork cropped to the 777 with its orbit, for the header, admin and favicon
 * Replace with vector masters when available; every placement goes through this component.
 */
export function Logo({
  variant = "mark",
  className = "",
  priority = false,
}: {
  variant?: "mark" | "full";
  className?: string;
  priority?: boolean;
}) {
  if (variant === "full") {
    return (
      <Image src="/brand/777-car-club-lockup.png" alt="777 Car Club, Private Automotive Circle" width={1030} height={411}
        className={`h-auto ${className}`} priority={priority} />
    );
  }
  return (
    <Image src="/brand/777-mark.png" alt="777 Car Club" width={1030} height={286}
      className={`h-auto ${className}`} priority={priority} />
  );
}

/** Parent-company line for the footer (no separate 777 Group artwork is used on this site). */
export function GroupMark({ className = "" }: { className?: string }) {
  return (
    <span className={`text-small text-faint ${className}`}>
      A <span className="text-ivory-dim">777 Group</span> company
    </span>
  );
}
