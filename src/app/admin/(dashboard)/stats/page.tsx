import type { Metadata } from "next";
import type { ReactNode } from "react";
import { requireAdmin } from "@/lib/auth";
import { foldTail, loadStats } from "@/lib/stats";
import { PageHeader } from "@/components/admin/PageHeader";
import { Panel, PanelHeader } from "@/components/admin/ui";
import { BarList, ChartEmpty, Columns, Donut } from "@/components/admin/Charts";

export const metadata: Metadata = { title: "Stats" };

export default async function StatsPage() {
  const { supabase } = await requireAdmin();
  let s: Awaited<ReturnType<typeof loadStats>>;
  try {
    s = await loadStats(supabase);
  } catch (e) {
    console.error("[stats]", e);
    return (
      <div className="space-y-8">
        <PageHeader title="Stats" />
        <p role="alert" className="text-danger">The stats could not be loaded. Please refresh the page.</p>
      </div>
    );
  }
  const k = s.kpis;
  const tiles: { label: string; value: ReactNode; hint: string }[] = [
    { label: "Active members", value: k.members, hint: `${k.makes} ${k.makes === 1 ? "make" : "makes"}, ${k.models} ${k.models === 1 ? "model" : "models"}` },
    { label: "Applications", value: k.applications, hint: k.needsReview ? `${k.needsReview} open with a vehicle to review` : "All time" },
    { label: "Approval rate", value: k.approvalRate === null ? "–" : `${k.approvalRate}%`, hint: k.decided ? `Of ${k.decided} decided` : "No decisions yet" },
    { label: "Events held", value: k.eventsHeld, hint: k.avgAttendance === null ? "No events yet" : `${k.avgAttendance} members on average` },
    { label: "Time to decide", value: k.medianDecisionDays === null ? "–" : `${k.medianDecisionDays}d`, hint: "Median, submitted to decision" },
  ];

  return (
    <div className="space-y-8">
      <PageHeader title="Stats" description="Live figures from members, applications and event attendance." />

      <dl className="grid grid-cols-2 gap-2 sm:gap-3 lg:grid-cols-5">
        {tiles.map((t) => (
          <div key={t.label} className="rounded-[var(--radius-panel)] border border-line bg-ink-2 p-4 sm:p-5">
            <dt className="text-small font-medium text-mute">{t.label}</dt>
            <dd className="title mt-3 text-[1.75rem] tabular-nums leading-none sm:text-[2.25rem]">{t.value}</dd>
            <dd className="mt-2 text-small text-mute">{t.hint}</dd>
          </div>
        ))}
      </dl>

      <Section title="Cars in the club" description="Active members only.">
        <div className="grid gap-6 xl:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
          <Chart title="By manufacturer" description="Members per make, most first.">
            <BarList data={s.byMake} unit={["car", "cars"]} empty="No members yet. Makes appear here as applications are approved." />
          </Chart>
          <Chart title="By model year" description="Grouped by decade, newest first.">
            <BarList data={s.byDecade} unit={["car", "cars"]} empty="No members yet." />
          </Chart>
        </div>
        <Chart title="Models within each make" description="How many of each model the club has.">
          {s.modelsByMake.length ? (
            <ul className="grid gap-x-8 gap-y-8 md:grid-cols-2 2xl:grid-cols-3">
              {s.modelsByMake.map((mk) => (
                <li key={mk.make}>
                  <h4 className="mb-3 flex items-baseline justify-between gap-3 border-b border-line pb-2 text-sm">
                    <span className="font-semibold text-ivory">{mk.make}</span>
                    <span className="text-mute">{mk.total} {mk.total === 1 ? "car" : "cars"}, {mk.models.length} {mk.models.length === 1 ? "model" : "models"}</span>
                  </h4>
                  <BarList data={mk.models} unit={["car", "cars"]} empty="" scaleMax={mk.total} />
                </li>
              ))}
            </ul>
          ) : <ChartEmpty>No members yet.</ChartEmpty>}
        </Chart>
      </Section>

      <Section title="Event attendance" description="Recorded on each event's page under Attendance.">
        <div className="grid gap-6 xl:grid-cols-2">
          <Chart title="Attendance per event" description="Most recent events first.">
            <BarList data={s.attendanceByEvent} unit={["member", "members"]} empty="No events held yet. Mark attendance on an event to see it here." />
          </Chart>
          <Chart title="How often members come" description="Active members by number of events attended.">
            <BarList data={k.members ? s.attendanceBands : []} unit={["member", "members"]} empty="No members yet." />
          </Chart>
        </div>
        <Chart title="Most active members" description="Top 10 by events attended.">
          <BarList data={s.topMembers} unit={["event", "events"]} empty="No attendance recorded yet." />
        </Chart>
      </Section>

      <Section title="Members and applications">
        <div className="grid gap-6 xl:grid-cols-2">
          <Chart title="Nationalities" description={s.unknownNationality ? `Active members. ${s.unknownNationality} joined before nationality was asked.` : "Active members."}>
            <Donut data={foldTail(s.nationalities, 5)} total="members" empty="No nationalities recorded yet." />
          </Chart>
          <Chart title="Application outcomes" description="All applications by current status.">
            <Donut data={s.byStatus} total="applications" empty="No applications yet." />
          </Chart>
        </div>
        <div className="grid gap-6 xl:grid-cols-2">
          <Chart title="Applications per month" description="Last 12 months, by date submitted.">
            <Columns data={s.months} unit={["application", "applications"]} empty="No applications in the last 12 months." />
          </Chart>
          <Chart title="How applicants heard about us" description="All applications that answered.">
            <BarList data={s.referral} unit={["application", "applications"]} empty="No answers yet." />
          </Chart>
        </div>
      </Section>
    </div>
  );
}

function Section({ title, description, children }: { title: string; description?: string; children: ReactNode }) {
  return (
    <section className="space-y-4">
      <div className="flex flex-wrap items-baseline justify-between gap-2 pt-2">
        <h2 className="text-lg font-semibold text-ivory">{title}</h2>
        {description && <p className="text-small text-mute">{description}</p>}
      </div>
      <div className="space-y-6">{children}</div>
    </section>
  );
}

function Chart({ title, description, children }: { title: string; description?: string; children: ReactNode }) {
  return (
    <Panel>
      <PanelHeader title={title} description={description} />
      <div className="p-5 sm:p-6">{children}</div>
    </Panel>
  );
}
