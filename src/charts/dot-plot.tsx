import { scaleLinear } from "d3-scale";
import { change, formatter } from "../lib/format.js";
import { Label } from "./axis.js";
import { rowLayout } from "./bar-chart.js";
import { distinct, LINE, num, pct, px, str, textWidth } from "./geometry.js";
import { Canvas, ChartBox, chartName, type ChartProps, CONTEXT, Framed, listed, painter, useSelection, Variants } from "./plot.js";

export interface DotPlotProps extends ChartProps {
  /** Field with the name of each row. */
  label: string;
  /** Field with the end, or the only, figure. */
  to: string;
  /** Field with the start figure. Without it each row is a single dot. */
  from?: string;
  /** What the two ends are, for the key and the table: "2022", "2026". */
  fromName?: string;
  toName?: string;
  /** Field that colours the rows. */
  colorBy?: string;
  /** change: by how much each moved. Default: by the end figure, largest first. */
  sort?: "to" | "from" | "change" | "none";
  /** Start the scale at zero. Default false: dots show position, not length, so they don't need it. */
  zero?: boolean;
  domain?: [number, number];
}

/** Before and after, or low and high: a hollow dot, a line and a solid dot per row, each with its figure. */
export function DotPlot(props: DotPlotProps) {
  const { data, label, to, from, fromName = "Start", toName = "End", colorBy, sort = "to", zero, domain, format, colors } = props;
  const fmt = formatter(format);
  const kinds = distinct(data, colorBy);
  const pick = useSelection(props, [...new Set([...kinds.filter(Boolean), ...distinct(data, label)])]);
  const color = painter(kinds, colors, "series", pick.list);
  const rows = data.flatMap((r) => { const b = num(r[to]); if (b === null) return []; return [{ name: str(r[label]), group: colorBy ? str(r[colorBy]) : "", a: from ? num(r[from]) : null, b }]; });
  const delta = (r: { a: number | null; b: number }) => r.b - (r.a ?? r.b);
  if (sort !== "none") rows.sort((p, q) => (sort === "change" ? delta(q) - delta(p) : sort === "from" ? (q.a ?? q.b) - (p.a ?? p.b) : q.b - p.b));
  const all = rows.flatMap((r) => (r.a === null ? [r.b] : [r.a, r.b])).concat(zero ? [0] : []);
  const scale = scaleLinear().domain(domain ?? [Math.min(...all), Math.max(...all)]).range([0, 1]);
  const F = (v: number) => (all.length > 1 && scale.domain()[0] !== scale.domain()[1] ? scale(v) : 0.5);
  const on = (r: { name: string; group: string }) => pick.on(r.name, r.group);
  const paint = (r: { name: string; group: string }) => (on(r) ? color(r.group) : CONTEXT);
  const wide = Math.ceil(Math.max(0, ...all.map((v) => textWidth(fmt(v), { face: "data" })))) + 10;
  const summary = props.summary ?? (rows.length ? `${rows.length} rows${from ? `, ${fromName} to ${toName}` : ""}. ${listed(rows.slice(0, 5).map((r) => `${r.name} ${r.a === null ? "" : `${fmt(r.a)} to `}${fmt(r.b)}`))}${rows.length > 5 ? `, and ${rows.length - 5} more` : ""}.` : "Nothing to show.");
  const plot = (
    <ChartBox moveOn={[data, sort, domain?.join()]}>
      <Variants>{(kind) => {
        const { ml, lines, tops, marks, heights, height } = rowLayout(rows.map((r) => r.name), kind, 12, wide);
        return (
          <Canvas name={chartName(props, `Dot plot of ${to} by ${label}`)} summary={summary} height={Math.ceil(height)} ml={ml} mr={wide}
            nav={{
              count: rows.length, locate: (_f, y) => { const i = tops.findIndex((t, n) => y >= t && y < t + heights[n]!); return i < 0 ? null : i; }, select: pick.toggle && ((i) => pick.toggle!(rows[i]!.name)),
              at: (i) => { const r = rows[i]!; return { f: F(r.b), y: marks[i]!, tip: { kicker: r.group || undefined, swatch: r.group ? color(r.group) : undefined, title: r.name, ...(r.a === null ? { figure: fmt(r.b) } : { facts: [{ label: fromName, value: fmt(r.a) }, { label: toName, value: fmt(r.b) }, { label: "Change", value: r.a ? change(delta(r) / Math.abs(r.a)) : fmt(delta(r)) }] }) } }; },
            }}>
            {(active) => rows.map((r, i) => {
              const back = r.a !== null && r.b < r.a, y = px(marks[i]!), quiet = !on(r);
              return (
                <g key={r.name} data-active={active === i ? "" : undefined}>
                  <Label f={0} dx={-ml} y={kind === "narrow" ? tops[i]! + LINE / 2 : y} lines={lines[i]!} quiet={quiet} />
                  <line className="ub-row-rule" x1="0%" x2="100%" y1={y} y2={y} />
                  {r.a !== null && <line className="ub-range" x1={pct(F(r.a))} x2={pct(F(r.b))} y1={y} y2={y} style={{ stroke: paint(r) }} />}
                  {r.a !== null && <circle className="ub-dot" data-hollow="" cx={pct(F(r.a))} cy={y} r={4.5} style={{ stroke: paint(r) }} />}
                  <circle className="ub-dot" cx={pct(F(r.b))} cy={y} r={5} style={{ fill: paint(r) }} />
                  {r.a !== null && <Label className="ub-value" halo f={F(r.a)} dx={back ? 9 : -9} anchor={back ? "start" : "end"} y={y} lines={[fmt(r.a)]} quiet />}
                  <Label className="ub-value" halo f={F(r.b)} dx={back ? -9 : 9} anchor={back ? "end" : "start"} y={y} lines={[fmt(r.b)]} quiet={quiet} />
                </g>
              );
            })}
          </Canvas>
        );
      }}</Variants>
    </ChartBox>
  );
  const ends = from ? [{ id: "\u0000a", label: fromName, color: "var(--color-ink-muted)", shape: "ring" as const }, { id: "\u0000b", label: toName, color: "var(--color-ink-muted)", shape: "dot" as const }] : [];
  return (
    <Framed props={props} parts={{
      items: [...ends, ...kinds.filter(Boolean).map((k) => ({ id: k, color: color(k), shape: "dot" as const }))], needed: !!from || kinds.length > 1,
      table: {
        columns: [{ key: "n", label: cap(label) }, ...(colorBy ? [{ key: "g", label: cap(colorBy) }] : []), ...(from ? [{ key: "a", label: fromName, format: format ?? NUMBER }] : []), { key: "b", label: from ? toName : cap(to), format: format ?? NUMBER }, ...(from ? [{ key: "d", label: "Change", format: format ?? NUMBER }] : [])],
        rows: rows.map((r) => ({ n: r.name, g: r.group, a: r.a, b: r.b, d: r.a === null ? null : r.b - r.a })),
      },
    }}>{plot}</Framed>
  );
}
const NUMBER = { kind: "number" as const };
const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
