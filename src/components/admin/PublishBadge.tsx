export function PublishBadge({ published }: { published: boolean }) {
  return published ? (
    <span className="inline-flex h-6 shrink-0 items-center gap-1.5 rounded-full border border-gold/50 px-2.5 text-xs font-medium text-gold">
      <span aria-hidden="true" className="size-1.5 rounded-full bg-gold" /> Published
    </span>
  ) : (
    <span className="inline-flex h-6 shrink-0 items-center gap-1.5 rounded-full border border-dashed border-line-hover px-2.5 text-xs font-medium text-mute">
      <span aria-hidden="true" className="size-1.5 rounded-full border border-mute" /> Draft
    </span>
  );
}
