import type { CSSProperties } from "react";
import { AreaChart } from "./area-chart.js";
import { BarChart } from "./bar-chart.js";
import { distinct, num, type Row, str } from "./geometry.js";
import { LineChart } from "./line-chart.js";
import { type ChartProps, Framed } from "./plot.js";
import type { FormatSpec } from "../lib/format.js";

export interface SmallMultiplesProps extends Omit<ChartProps, "legend" | "hidden" | "bindHidden" | "show" | "bindShow"> {
  /** Field that makes the panels: one per value, in the data's order. */
  facet: string;
  kind?: "line" | "area" | "bar";
  /** Field across (line, area) or the bars' names (bar). */
  x: string;
  y: string;
  /** Field that splits a panel into lines or bands. */
  series?: string;
  xFormat?: FormatSpec;
  /** Order the panels by their last (line, area) or total (bar) figure. */
  sort?: "data" | "desc";
  /** Every panel on one scale, so they can be compared. Default true. */
  shared?: boolean;
  /** Line only, without `series`: the other panels' lines in grey behind each one. */
  context?: boolean;
  zero?: boolean;
  /** Height of one panel. */
  height?: number;
}

/** Container widths where the number of panels in a row may change (chart.css), and the least width of a panel with its gap. */
const ACROSS = [0, 480, 640, 980, 1240], PANEL = 196, PANEL_GAP = 20;
/** Panels in a row for `n` of them: full rows where possible, else a last row at least half full. Never one left over if that can be helped. */
export function across(n: number, width: number): number {
  const most = Math.max(1, Math.min(n, Math.floor((width + PANEL_GAP) / PANEL)));
  const tries = Array.from({ length: most }, (_, i) => most - i).filter((c) => c >= most * 0.6);
  return tries.find((c) => n % c === 0) ?? tries.find((c) => n % c >= c / 2) ?? most;
}

/** The same small chart once per group, on one scale. Better than one chart with more than about five lines. */
export function SmallMultiples(props: SmallMultiplesProps) {
  const { data, facet, kind = "line", x, y, series, xFormat, format, sort = "data", shared = true, context, zero = true, height = 130, colors } = props;
  const facets = distinct(data, facet);
  const rowsOf = (f: string) => data.filter((r) => str(r[facet]) === f);
  const size = (rows: Row[]) => (kind === "bar" ? rows.reduce((s, r) => s + (num(r[y]) ?? 0), 0) : num(rows.at(-1)?.[y]) ?? 0);
  if (sort === "desc") facets.sort((a, b) => size(rowsOf(b)) - size(rowsOf(a)));

  // stacked panels need room for the sum at each x, lines only for the highest value
  const peaks = facets.map((f) => {
    const rows = rowsOf(f), sums = new Map<string, number>();
    for (const r of rows) { const k = kind === "line" ? `${str(r[x])}\u0000${series ? str(r[series]) : ""}` : str(r[x]); sums.set(k, (sums.get(k) ?? 0) + (num(r[y]) ?? 0)); }
    return [...sums.values()];
  });
  const every = peaks.flat(), lo = Math.min(...every, ...(zero || kind !== "line" ? [0] : [])), hi = Math.max(...every, ...(zero || kind !== "line" ? [0] : []));
  const step = nice((hi - lo || 1) / 3);
  const domain: [number, number] | undefined = shared && every.length ? [Math.floor(lo / step) * step, Math.ceil(hi / step) * step] : undefined;

  const panels = (
    <div className="ub-multiples-box"><div className="ub-multiples" role="list" style={Object.fromEntries(ACROSS.map((w, i) => [`--across-${i}`, across(facets.length, w)])) as CSSProperties}>
      {facets.map((f) => {
        const common = { format, height, domain, compact: true, colors, name: `${f}${props.subtitle ? `, ${props.subtitle}` : ""}`, highlight: props.highlight, onHighlightChange: props.onHighlightChange, bind: props.bind, legend: "none" as const };
        return (
          <div key={f} className="ub-multiple" role="listitem">
            <strong>{f}</strong>
            {kind === "bar" ? <BarChart {...common} data={rowsOf(f)} label={x} value={y} series={series} orientation="vertical" />
              : kind === "area" ? <AreaChart {...common} data={rowsOf(f)} x={x} y={y} series={series} xFormat={xFormat} />
                : context && !series ? <LineChart {...common} data={data} x={x} y={y} series={facet} highlight={f} bind={undefined} xFormat={xFormat} zero={zero} colors={Object.fromEntries(facets.map((g) => [g, colors?.[g] ?? 0]))} />
                  : <LineChart {...common} data={rowsOf(f)} x={x} y={y} series={series} xFormat={xFormat} zero={zero} />}
          </div>
        );
      })}
    </div></div>
  );
  return (
    <Framed props={{ ...props, legend: "none" }} parts={{
      items: [], needed: false,
      table: {
        columns: [{ key: "f", label: cap(facet) }, { key: "x", label: cap(x) }, ...(series ? [{ key: "s", label: cap(series) }] : []), { key: "v", label: cap(y), format: format ?? { kind: "number" } }],
        rows: data.map((r) => ({ f: str(r[facet]), x: str(r[x]), s: series ? str(r[series]) : "", v: num(r[y]) })),
      },
    }}>{panels}</Framed>
  );
}
/** 1, 2, 2.5 or 5 times a power of ten, at or above v. */
const nice = (v: number) => { const p = 10 ** Math.floor(Math.log10(v)), m = v / p; return (m <= 1 ? 1 : m <= 2 ? 2 : m <= 2.5 ? 2.5 : m <= 5 ? 5 : 10) * p; };
const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
