/** Shown instantly when moving between admin pages while the server fetches fresh data. */
export default function AdminLoading() {
  return (
    <div aria-busy="true" aria-live="polite" className="animate-pulse motion-reduce:animate-none">
      <span className="sr-only">Loading…</span>
      <div className="h-9 w-56 rounded-ctl bg-ink-3" />
      <div className="mt-3 h-4 w-80 max-w-full rounded-ctl bg-ink-3/70" />
      <div className="mt-8 grid gap-3 sm:grid-cols-3">
        {[0, 1, 2].map((i) => (
          <div key={i} className="h-24 rounded-panel border border-line bg-ink-2" />
        ))}
      </div>
      <div className="mt-6 rounded-panel border border-line bg-ink-2">
        {[0, 1, 2, 3, 4, 5].map((i) => (
          <div key={i} className="flex items-center gap-4 border-b border-line px-5 py-4 last:border-b-0">
            <div className="size-10 rounded-ctl bg-ink-3" />
            <div className="h-4 flex-1 rounded-ctl bg-ink-3/80" />
            <div className="hidden h-4 w-24 rounded-ctl bg-ink-3/60 sm:block" />
          </div>
        ))}
      </div>
    </div>
  );
}
