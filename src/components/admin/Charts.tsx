"use client";
import { useRef, useState, type ReactNode } from "react";

export type Datum = { key: string; label: string; value: number; note?: string };

/**
 * Chart kit for the admin Stats page (dark surface #131518).
 * - Single-series bars use the brand gold; parts of a whole use the validated dark categorical
 *   order below (blue, orange, aqua, yellow, magenta; adjacent CVD ΔE ≥ 11 on #131518), then
 *   a neutral gray for "Other". Hues follow the entity's position in the data, never cycled.
 * - Every chart prints its figures as text, so nothing relies on colour or hover alone.
 */
export const SERIES = ["#338ced", "#e76624", "#00a888", "#d28e05", "#e24d8b"];
const OTHER_GRAY = "#5b6068";
const GOLD = "var(--color-gold)";
const colorFor = (d: Datum, i: number) => (d.key === "__other" ? OTHER_GRAY : SERIES[i] ?? OTHER_GRAY);
const pct = (v: number, total: number) => (total ? `${Math.round((v / total) * 100)}%` : "0%");

type Tip = { x: number; y: number; title: string; body: string } | null;

function useTip() {
  const box = useRef<HTMLDivElement>(null);
  const [tip, setTip] = useState<Tip>(null);
  const show = (e: React.MouseEvent | React.FocusEvent, title: string, body: string) => {
    const r = box.current?.getBoundingClientRect();
    if (!r) return;
    if ("clientX" in e) setTip({ x: e.clientX - r.left, y: e.clientY - r.top, title, body });
    else {
      const t = (e.target as HTMLElement).getBoundingClientRect();
      setTip({ x: t.left - r.left + t.width / 2, y: t.top - r.top, title, body });
    }
  };
  const node = tip && (
    <div role="presentation" className="pointer-events-none absolute z-10 -translate-x-1/2 -translate-y-[calc(100%+12px)] whitespace-nowrap rounded-[var(--radius-ctl)] border border-line-strong bg-ink px-3 py-2 text-small shadow-[0_12px_24px_-8px_rgb(0_0_0/0.6)]"
      style={{ left: tip.x, top: tip.y }}>
      <p className="font-medium text-ivory">{tip.title}</p>
      <p className="mt-0.5 text-mute">{tip.body}</p>
    </div>
  );
  return { box, show, hide: () => setTip(null), node };
}

export function ChartEmpty({ children }: { children: ReactNode }) {
  return <p className="flex min-h-28 items-center justify-center rounded-[var(--radius-ctl)] border border-dashed border-line px-6 py-8 text-center text-sm text-mute">{children}</p>;
}

/** Ranked horizontal bars, one hue. Name left, figure right, bar underneath on one shared scale. */
export function BarList({ data, unit, empty, color = GOLD, scaleMax }: {
  data: Datum[]; unit: [singular: string, plural: string]; empty: string; color?: string; scaleMax?: number;
}) {
  const { box, show, hide, node } = useTip();
  if (!data.length || data.every((d) => d.value === 0) && !scaleMax) return <ChartEmpty>{empty}</ChartEmpty>;
  const total = data.reduce((s, d) => s + d.value, 0);
  const max = scaleMax ?? Math.max(...data.map((d) => d.value), 1);
  return (
    <div ref={box} className="relative">
      <ul className="space-y-3.5">
        {data.map((d) => {
          const tip = `${d.value} ${d.value === 1 ? unit[0] : unit[1]}${d.note ? ` ${d.note}` : ""} · ${pct(d.value, total)} of total`;
          return (
            <li key={d.key} tabIndex={0} aria-label={`${d.label}: ${tip}`} className="group rounded-[0.25rem] outline-offset-4"
              onMouseMove={(e) => show(e, d.label, tip)} onMouseLeave={hide} onFocus={(e) => show(e, d.label, tip)} onBlur={hide}>
              <div className="flex items-baseline justify-between gap-4 text-sm">
                <span className="min-w-0 truncate text-ivory-dim group-hover:text-ivory">{d.label}</span>
                <span className="shrink-0 tabular-nums text-ivory">{d.value}{d.note && <span className="ml-1 text-mute">{d.note}</span>}</span>
              </div>
              <div className="mt-1.5 h-2 rounded-full bg-ink-4">
                <div className="h-2 rounded-full transition-[width] duration-500 group-hover:brightness-110"
                  style={{ width: `${Math.max((d.value / max) * 100, d.value ? 1.5 : 0)}%`, background: color }} />
              </div>
            </li>
          );
        })}
      </ul>
      {node}
    </div>
  );
}

/** Donut for one whole split into a few parts (≤ 5 + Other), with a legend that lists every figure. */
export function Donut({ data, total: totalLabel, empty }: { data: Datum[]; total: string; empty: string }) {
  const { box, show, hide, node } = useTip();
  const [active, setActive] = useState<string | null>(null);
  const total = data.reduce((s, d) => s + d.value, 0);
  if (!total) return <ChartEmpty>{empty}</ChartEmpty>;
  const R = 60, r = 42, C = 80;
  const starts = data.map((_, i) => data.slice(0, i).reduce((s, x) => s + x.value, 0));
  const arcs = data.map((d, i) => {
    const sweep = (d.value / total) * Math.PI * 2;
    const a0 = -Math.PI / 2 + (starts[i] / total) * Math.PI * 2, a1 = a0 + sweep;
    const large = sweep > Math.PI ? 1 : 0;
    // Rounded so server and browser produce identical strings (no hydration mismatch).
    const p = (rad: number, a: number) => `${(C + rad * Math.cos(a)).toFixed(2)} ${(C + rad * Math.sin(a)).toFixed(2)}`;
    const path = sweep >= Math.PI * 2 - 1e-6
      ? `M ${C} ${C - R} A ${R} ${R} 0 1 1 ${C - 0.01} ${C - R} L ${C - 0.01} ${C - r} A ${r} ${r} 0 1 0 ${C} ${C - r} Z`
      : `M ${p(R, a0)} A ${R} ${R} 0 ${large} 1 ${p(R, a1)} L ${p(r, a1)} A ${r} ${r} 0 ${large} 0 ${p(r, a0)} Z`;
    return { d, i, path };
  });
  const focus = data.find((d) => d.key === active);
  return (
    <div ref={box} className="relative flex flex-col items-center gap-6 sm:flex-row sm:items-center">
      <svg viewBox="0 0 160 160" className="size-40 shrink-0" role="img" aria-label={`${totalLabel}: ${data.map((d) => `${d.label} ${d.value}`).join(", ")}`}>
        {arcs.map(({ d, i, path }) => (
          <path key={d.key} d={path} fill={colorFor(d, i)} stroke="var(--color-ink-2)" strokeWidth={2} strokeLinejoin="round"
            opacity={active && active !== d.key ? 0.35 : 1} className="transition-opacity duration-150"
            onMouseMove={(e) => { setActive(d.key); show(e, d.label, `${d.value} · ${pct(d.value, total)}`); }}
            onMouseLeave={() => { setActive(null); hide(); }} />
        ))}
        <text x={C} y={C - 2} textAnchor="middle" className="fill-ivory text-[22px] font-semibold tabular-nums">{focus ? focus.value : total}</text>
        <text x={C} y={C + 16} textAnchor="middle" className="fill-[var(--color-mute)] text-[9px]">{focus ? pct(focus.value, total) : totalLabel}</text>
      </svg>
      <ul className="w-full min-w-0 space-y-2">
        {data.map((d, i) => (
          <li key={d.key} tabIndex={0} onMouseEnter={() => setActive(d.key)} onMouseLeave={() => setActive(null)}
            onFocus={() => setActive(d.key)} onBlur={() => setActive(null)}
            className={`flex items-center gap-3 rounded-[0.25rem] text-sm outline-offset-2 ${active && active !== d.key ? "opacity-50" : ""}`}>
            <span aria-hidden="true" className="size-2.5 shrink-0 rounded-[2px]" style={{ background: colorFor(d, i) }} />
            <span className="min-w-0 flex-1 truncate text-ivory-dim">{d.label}</span>
            <span className="tabular-nums text-ivory">{d.value}</span>
            <span className="w-10 text-right tabular-nums text-mute">{pct(d.value, total)}</span>
          </li>
        ))}
      </ul>
      {node}
    </div>
  );
}

/** Vertical columns over time (e.g. applications per month). Values on hover/focus; axis prints the max. */
export function Columns({ data, unit, empty }: { data: Datum[]; unit: [string, string]; empty: string }) {
  const { box, show, hide, node } = useTip();
  const max = Math.max(...data.map((d) => d.value), 0);
  if (!max) return <ChartEmpty>{empty}</ChartEmpty>;
  const top = niceMax(max);
  return (
    <div ref={box} className="relative">
      <div className="flex h-44 items-stretch gap-3">
        <div aria-hidden="true" className="flex w-6 flex-col justify-between text-right text-xs tabular-nums text-faint">
          <span>{top}</span><span>{top / 2}</span><span>0</span>
        </div>
        <ol className="relative grid flex-1 items-end gap-1.5 border-b border-line" style={{ gridTemplateColumns: `repeat(${data.length}, minmax(0, 1fr))` }}>
          <span aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-0 border-t border-dashed border-line" />
          <span aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-1/2 border-t border-dashed border-line" />
          {data.map((d) => {
            const body = `${d.value} ${d.value === 1 ? unit[0] : unit[1]}`;
            return (
              <li key={d.key} tabIndex={0} aria-label={`${d.note ?? d.label}: ${body}`} className="group relative flex h-full items-end outline-offset-2"
                onMouseMove={(e) => show(e, d.note ?? d.label, body)} onMouseLeave={hide} onFocus={(e) => show(e, d.note ?? d.label, body)} onBlur={hide}>
                <span className="block w-full rounded-t-[4px] bg-gold/85 transition-colors group-hover:bg-gold"
                  style={{ height: `${(d.value / top) * 100}%`, minHeight: d.value ? 3 : 0 }} />
              </li>
            );
          })}
        </ol>
      </div>
      <div aria-hidden="true" className="ml-9 mt-2 grid gap-1.5 text-center text-[0.6875rem] text-faint" style={{ gridTemplateColumns: `repeat(${data.length}, minmax(0, 1fr))` }}>
        {data.map((d) => <span key={d.key} className="truncate">{d.label}</span>)}
      </div>
      {node}
    </div>
  );
}

function niceMax(v: number) {
  if (v <= 4) return 4;
  const step = Math.pow(10, Math.floor(Math.log10(v)));
  for (const m of [1, 2, 2.5, 5, 10]) if (m * step >= v && (m * step) % 2 === 0) return m * step;
  return Math.ceil(v / 2) * 2;
}
