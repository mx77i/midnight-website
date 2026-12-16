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
// Restrained grayscale: emphasis by fill/border weight, not colour.
const STYLES: Record<string, string> = {
  pending: "border-ivory/70 text-ivory",
  info_requested: "border-dashed border-mute text-mute",
  approved: "border-ivory bg-ivory text-ink",
  active: "border-ivory bg-ivory text-ink",
  rejected: "border-line-strong text-faint",
  inactive: "border-line-strong text-faint",
  upcoming: "border-ivory/70 text-ivory",
  completed: "border-line-strong text-mute",
  cancelled: "border-line-strong text-faint line-through",
  potential: "border-line-strong text-mute",
  contacted: "border-ivory/70 text-ivory",
};

export function StatusBadge({ status }: { status: string }) {
  return (
    <span className={`inline-flex h-6 items-center whitespace-nowrap border px-2 text-[0.625rem] font-medium uppercase tracking-[0.16em] ${STYLES[status] ?? "border-line text-mute"}`}>
      {LABELS[status] ?? status}
    </span>
  );
}
