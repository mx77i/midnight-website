const LABELS: Record<string, string> = {
  pending: "Pending",
  info_requested: "Info requested",
  approved: "Approved",
  rejected: "Rejected",
  active: "Active",
  inactive: "Inactive",
  upcoming: "Upcoming",
  completed: "Completed",
  cancelled: "Cancelled",
  potential: "Potential",
  contacted: "Contacted",
};

/**
 * Status is carried by three things at once, never colour alone:
 * the label, a distinct glyph shape, and the badge's fill weight.
 */
type Glyph = "ring" | "half" | "dot" | "dash" | "check" | "cross";
const GLYPH: Record<string, Glyph> = {
  pending: "ring",
  info_requested: "half",
  approved: "check",
  active: "dot",
  rejected: "cross",
  inactive: "dash",
  upcoming: "ring",
  completed: "check",
  cancelled: "cross",
  potential: "dash",
  contacted: "half",
};
const STYLES: Record<string, string> = {
  pending: "border-ivory/35 text-ivory",
  info_requested: "border-line-strong text-ivory-dim",
  approved: "border-ivory/80 bg-ivory text-ink",
  active: "border-ivory/80 bg-ivory text-ink",
  rejected: "border-line text-faint",
  inactive: "border-line text-faint",
  upcoming: "border-ivory/35 text-ivory",
  completed: "border-line-strong text-mute",
  cancelled: "border-line text-faint",
  potential: "border-line-strong text-mute",
  contacted: "border-ivory/35 text-ivory",
};

function GlyphIcon({ g }: { g: Glyph }) {
  const common = { width: 10, height: 10, viewBox: "0 0 10 10", "aria-hidden": true as const, className: "shrink-0" };
  switch (g) {
    case "ring": return <svg {...common}><circle cx="5" cy="5" r="3.6" fill="none" stroke="currentColor" strokeWidth="1.4" /></svg>;
    case "half": return <svg {...common}><circle cx="5" cy="5" r="3.6" fill="none" stroke="currentColor" strokeWidth="1.4" /><path d="M5 1.4a3.6 3.6 0 0 1 0 7.2Z" fill="currentColor" /></svg>;
    case "dot": return <svg {...common}><circle cx="5" cy="5" r="3.2" fill="currentColor" /></svg>;
    case "dash": return <svg {...common}><path d="M2 5h6" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" /></svg>;
    case "check": return <svg {...common}><path d="m1.8 5.3 2.1 2.1 4.3-4.6" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" /></svg>;
    case "cross": return <svg {...common}><path d="m2.5 2.5 5 5M7.5 2.5l-5 5" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" /></svg>;
  }
}

export function StatusBadge({ status }: { status: string }) {
  return (
    <span className={`inline-flex h-6 items-center gap-1.5 whitespace-nowrap rounded-full border px-2.5 text-xs font-medium ${STYLES[status] ?? "border-line text-mute"}`}>
      <GlyphIcon g={GLYPH[status] ?? "ring"} />
      {LABELS[status] ?? status}
    </span>
  );
}
