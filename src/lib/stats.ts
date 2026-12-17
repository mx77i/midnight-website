import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import { countryName } from "@/lib/countries";

export type Datum = { key: string; label: string; value: number; note?: string };

type MemberRow = { id: string; full_name: string; manufacturer: string; model: string; model_year: number; nationality: string | null; status: string; joined_at: string };
type AppRow = { status: string; submitted_at: string; decided_at: string | null; referral_source: string | null; nationality: string | null; model_not_listed: boolean };
type EventRow = { id: string; title: string; starts_at: string | null; status: string; capacity: number | null; published: boolean };
type AttendanceRow = { event_id: string; member_id: string };

const count = <T,>(rows: T[], key: (r: T) => string | null | undefined) => {
  const m = new Map<string, number>();
  for (const r of rows) {
    const k = key(r);
    if (k) m.set(k, (m.get(k) ?? 0) + 1);
  }
  return m;
};
const ranked = (m: Map<string, number>, label: (k: string) => string = (k) => k): Datum[] =>
  [...m.entries()].map(([key, value]) => ({ key, label: label(key), value })).sort((a, b) => b.value - a.value || a.label.localeCompare(b.label));

/** Keep the first n parts, fold the rest into "Other". */
export function foldTail(data: Datum[], n: number): Datum[] {
  if (data.length <= n + 1) return data;
  const rest = data.slice(n).reduce((s, d) => s + d.value, 0);
  return [...data.slice(0, n), { key: "__other", label: `Other (${data.length - n})`, value: rest }];
}

export async function loadStats(supabase: SupabaseClient) {
  const [m, a, e, at] = await Promise.all([
    supabase.from("members").select("id, full_name, manufacturer, model, model_year, nationality, status, joined_at").limit(10000).returns<MemberRow[]>(),
    supabase.from("applications").select("status, submitted_at, decided_at, referral_source, nationality, model_not_listed").limit(20000).returns<AppRow[]>(),
    supabase.from("events").select("id, title, starts_at, status, capacity, published").limit(2000).returns<EventRow[]>(),
    supabase.from("event_attendance").select("event_id, member_id").limit(100000).returns<AttendanceRow[]>(),
  ]);
  const error = m.error ?? a.error ?? e.error ?? at.error;
  if (error) throw error;

  const members = (m.data ?? []).filter((r) => r.status === "active");
  const apps = a.data ?? [];
  const events = e.data ?? [];
  const attendance = at.data ?? [];
  const now = Date.now();

  // Cars in the club
  const byMake = ranked(count(members, (r) => r.manufacturer));
  const modelsByMake = byMake.map((mk) => ({
    make: mk.label,
    total: mk.value,
    models: ranked(count(members.filter((r) => r.manufacturer === mk.key), (r) => r.model)),
  }));
  const decades = count(members, (r) => `${Math.floor(r.model_year / 10) * 10}s`);
  const byDecade: Datum[] = [...decades.entries()].sort(([x], [y]) => y.localeCompare(x)).map(([key, value]) => ({ key, label: key, value }));
  const distinctModels = new Set(members.map((r) => `${r.manufacturer}\u0000${r.model}`)).size;

  // Attendance
  const activeIds = new Set(members.map((r) => r.id));
  const perEvent = count(attendance, (r) => r.event_id);
  const perMember = count(attendance.filter((r) => activeIds.has(r.member_id)), (r) => r.member_id);
  const heldEvents = events
    .filter((ev) => ev.status !== "cancelled" && (ev.status === "completed" || (ev.starts_at && new Date(ev.starts_at).getTime() < now) || perEvent.has(ev.id)))
    .sort((x, y) => (y.starts_at ?? "").localeCompare(x.starts_at ?? ""));
  const attendanceByEvent: Datum[] = heldEvents.slice(0, 12).map((ev) => ({
    key: ev.id,
    label: ev.title,
    value: perEvent.get(ev.id) ?? 0,
    note: ev.capacity ? `of ${ev.capacity}` : undefined,
  }));
  const nameById = new Map((m.data ?? []).map((r) => [r.id, r]));
  const topMembers = ranked(perMember).slice(0, 10).map((d) => {
    const mem = nameById.get(d.key);
    return { ...d, label: mem?.full_name ?? "Member", note: d.value === 1 ? "event" : "events" };
  });
  const bands: [string, (n: number) => boolean][] = [
    ["None yet", (n) => n === 0], ["1 event", (n) => n === 1], ["2 events", (n) => n === 2], ["3 to 5", (n) => n >= 3 && n <= 5], ["6 or more", (n) => n >= 6],
  ];
  const attendanceBands: Datum[] = bands.map(([label, test]) => ({ key: label, label, value: members.filter((r) => test(perMember.get(r.id) ?? 0)).length }));
  const totalAttendances = [...perEvent.entries()].filter(([id]) => heldEvents.some((ev) => ev.id === id)).reduce((s, [, n]) => s + n, 0);

  // People
  const nationalities = ranked(count(members, (r) => r.nationality), (k) => countryName(k) ?? k);
  const unknownNationality = members.filter((r) => !r.nationality).length;
  const referral = ranked(count(apps, (r) => r.referral_source));

  // Applications
  const decided = apps.filter((r) => r.status === "approved" || r.status === "rejected");
  const approved = apps.filter((r) => r.status === "approved").length;
  const statusLabel: Record<string, string> = { pending: "Pending", info_requested: "Awaiting information", approved: "Approved", rejected: "Rejected" };
  const byStatus = ["approved", "pending", "info_requested", "rejected"].map((k) => ({ key: k, label: statusLabel[k], value: apps.filter((r) => r.status === k).length })).filter((d) => d.value > 0);
  const months: Datum[] = [];
  const cursor = new Date();
  cursor.setUTCDate(1);
  for (let i = 11; i >= 0; i--) {
    const d = new Date(Date.UTC(cursor.getUTCFullYear(), cursor.getUTCMonth() - i, 1));
    const key = d.toISOString().slice(0, 7);
    months.push({
      key,
      label: d.toLocaleDateString("en-GB", { month: "short", timeZone: "UTC" }),
      value: apps.filter((r) => r.submitted_at.slice(0, 7) === key).length,
      note: d.toLocaleDateString("en-GB", { month: "long", year: "numeric", timeZone: "UTC" }),
    });
  }
  const decisionDays = decided.filter((r) => r.decided_at).map((r) => (new Date(r.decided_at!).getTime() - new Date(r.submitted_at).getTime()) / 86_400_000);
  const medianDecision = decisionDays.length ? median(decisionDays) : null;

  return {
    kpis: {
      members: members.length,
      makes: byMake.length,
      models: distinctModels,
      applications: apps.length,
      approvalRate: decided.length ? Math.round((approved / decided.length) * 100) : null,
      decided: decided.length,
      eventsHeld: heldEvents.length,
      avgAttendance: heldEvents.length ? Math.round((totalAttendances / heldEvents.length) * 10) / 10 : null,
      medianDecisionDays: medianDecision === null ? null : Math.round(medianDecision * 10) / 10,
      needsReview: apps.filter((r) => (r.status === "pending" || r.status === "info_requested") && r.model_not_listed).length,
    },
    byMake,
    modelsByMake,
    byDecade,
    attendanceByEvent,
    topMembers,
    attendanceBands,
    nationalities,
    unknownNationality,
    referral,
    byStatus,
    months,
  };
}

function median(xs: number[]) {
  const s = [...xs].sort((a, b) => a - b);
  const mid = Math.floor(s.length / 2);
  return s.length % 2 ? s[mid] : (s[mid - 1] + s[mid]) / 2;
}
