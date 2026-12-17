"use client";
import { useMemo, useState } from "react";
import { ActionForm } from "@/components/admin/ActionForm";
import { Input } from "@/components/ui/Field";
import { saveAttendance } from "@/app/admin/actions";

type Member = { id: string; full_name: string; manufacturer: string; model: string };

/** Tick who attended. Filtering only hides rows; ticked members stay submitted. */
export function AttendanceForm({ eventId, members, attended }: { eventId: string; members: Member[]; attended: string[] }) {
  const [checked, setChecked] = useState(() => new Set(attended));
  const [q, setQ] = useState("");
  const visible = useMemo(() => {
    const n = q.trim().toLowerCase();
    return n ? members.filter((m) => `${m.full_name} ${m.manufacturer} ${m.model}`.toLowerCase().includes(n)) : members;
  }, [members, q]);

  if (!members.length) return <p className="px-5 py-5 text-sm text-mute sm:px-6">There are no active members yet.</p>;

  return (
    <ActionForm action={saveAttendance} submitLabel="Save attendance" className="space-y-4 p-5 sm:p-6">
      <input type="hidden" name="event_id" value={eventId} />
      {[...checked].map((id) => <input key={id} type="hidden" name="member" value={id} />)}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <label htmlFor="attendance-search" className="sr-only">Search members</label>
        <Input id="attendance-search" type="search" placeholder="Search by name or car" value={q} onChange={(e) => setQ(e.target.value)} className="sm:max-w-xs" />
        <p className="text-sm text-mute" aria-live="polite"><span className="tabular-nums text-ivory">{checked.size}</span> of {members.length} attended</p>
      </div>
      <ul className="max-h-[26rem] divide-y divide-line overflow-y-auto rounded-[var(--radius-ctl)] border border-line">
        {visible.map((m) => (
          <li key={m.id}>
            <label className="flex cursor-pointer items-center gap-3 px-4 py-3 hover:bg-ink-3">
              <input type="checkbox" className="size-4 accent-[var(--color-gold)]" checked={checked.has(m.id)}
                onChange={(e) => setChecked((prev) => {
                  const next = new Set(prev);
                  if (e.target.checked) next.add(m.id); else next.delete(m.id);
                  return next;
                })} />
              <span className="min-w-0 flex-1 truncate text-sm text-ivory">{m.full_name}</span>
              <span className="hidden truncate text-small text-mute sm:block">{m.manufacturer} {m.model}</span>
            </label>
          </li>
        ))}
        {!visible.length && <li className="px-4 py-3 text-sm text-mute">No members match.</li>}
      </ul>
    </ActionForm>
  );
}
