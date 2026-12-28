import { useContext } from "react";
import { scaleLinear } from "d3-scale";
import { line as d3line } from "d3-shape";
import { formatter, type FormatSpec } from "../lib/format.js";
import { At, EndLabels, Label, layoutEnds, Stretch, ticksFor, XTicks, YAxis, yAxisRoom } from "./axis.js";
import { ExpandedHeight } from "./frame.js";
import { type Box, distinct, LINE, num, pct, placeLabels, px, type Row, str, TEXT, textWidth, TICK, wrap } from "./geometry.js";
import { Canvas, ChartBox, chartName, type ChartProps, CONTEXT, Framed, listed, painter, Tiers, useSelection, useShown, Variants } from "./plot.js";

export interface Reference { /** A level: a target, an average. */ y?: number; /** Or a moment. */ x?: string | number; label: string }
export interface Annotation { x: string | number; /** Whose line the note is about; default the first. */ series?: string; text: string }
export interface LineChartProps extends ChartProps {
  /** Field for the horizontal axis. Numbers are spaced by value, anything else evenly in the order given. */
  x: string;
  /** Field for the figure. */
  y: string;
  /** Field that splits the rows into lines. */
  series?: string;
  xFormat?: FormatSpec;
  height?: number;
  /** Start the axis at zero. Default true; false when small changes matter more than size. */
  zero?: boolean;
  /** Fixes the axis, so several charts can share one. */
  domain?: [number, number];
  references?: Reference[];
  annotations?: Annotation[];
  /** Name each line at its end. Default true. */
  endLabels?: boolean;
  /** Small: no end labels, first and last tick only. For small multiples. */
  compact?: boolean;
}

export interface SeriesModel { xs: { key: string; label: string; f: number }[]; get: (series: string, x: number) => number | null }
/** Turns long rows into a grid of series by x. */
export function gridOf(data: Row[], x: string, y: string, series: string | undefined, xFormat?: FormatSpec): SeriesModel {
  const raw = [...new Map(data.map((r) => [str(r[x]), r[x]])).values()];
  const numeric = raw.length > 0 && raw.every((v) => typeof v === "number");
  if (numeric) (raw as number[]).sort((a, b) => a - b);
  const lo = numeric ? (raw[0] as number) : 0, hi = numeric ? (raw.at(-1) as number) : Math.max(1, raw.length - 1);
  // plain numbers on this axis are nearly always years, which take no thousands comma
  const fmt = formatter(xFormat ?? { kind: "year" });
  const xs = raw.map((v, i) => ({ key: str(v), label: numeric ? fmt(v as number) : str(v), f: raw.length === 1 ? 0.5 : ((numeric ? (v as number) : i) - lo) / (hi - lo) }));
  const cells = new Map(data.map((r) => [`${series ? str(r[series]) : ""}\u0000${str(r[x])}`, num(r[y])]));
  return { xs, get: (s, i) => cells.get(`${s}\u0000${xs[i]!.key}`) ?? null };
}
export const nearestX = (xs: SeriesModel["xs"], f: number): number => xs.reduce((best, p, i) => (Math.abs(p.f - f) < Math.abs(xs[best]!.f - f) ? i : best), 0);

const TOP = 10, BOTTOM = 24;

/** Change over time, one line per series, each named at its end. */
export function LineChart(props: LineChartProps) {
  const { data, x, y, series, xFormat, format, height = 280, zero = true, domain, references, annotations, compact, endLabels = !compact, colors } = props;
  const H = useContext(ExpandedHeight) ?? height;
  const all = distinct(data, series);
  const { shown, hidden, setHidden } = useShown(props, all);
  const pick = useSelection(props, all);
  const grid = gridOf(data, x, y, series, xFormat);
  const { xs } = grid;
  const fmt = formatter(format);
  const color = painter(all, colors, "series", pick.list);
  const paint = (s: string) => (pick.on(s) ? color(s) : CONTEXT);

  const values = shown.flatMap((s) => xs.map((_, i) => grid.get(s, i))).filter((v) => v !== null).concat(references?.flatMap((r) => (r.y === undefined ? [] : [r.y])) ?? []);
  const lo = Math.min(...values, ...(zero ? [0] : [])), hi = Math.max(...values, ...(zero ? [0] : []));
  const scale = scaleLinear().domain(domain ?? (values.length ? [lo, hi === lo ? lo + 1 : hi] : [0, 1])).range([H - BOTTOM, TOP]);
  const tickCount = compact ? 3 : Math.max(3, Math.round(H / 64));
  if (!domain) scale.nice(tickCount);
  const ticks = scale.ticks(tickCount), tickText = ticksFor(ticks, format);
  const yOf = (v: number) => scale(v);

  // picked lines are drawn last, so they lie on top
  const order = [...shown].sort((a, b) => Number(pick.any && pick.on(a)) - Number(pick.any && pick.on(b)));
  const last = (s: string) => xs.findLastIndex((_, i) => grid.get(s, i) !== null);
  const ends = shown.flatMap((s) => { const i = last(s); return i < 0 ? [] : [{ id: s, text: s, value: fmt(grid.get(s, i)!), y: yOf(grid.get(s, i)!), rank: (pick.any && pick.on(s) ? 1e12 : 0) + grid.get(s, i)!, color: paint(s), quiet: !pick.on(s) }]; });
  const named = endLabels && !(all.length === 1 && !all[0]);
  const laid = { narrow: layoutEnds(named ? ends : [], TOP - 8, H - BOTTOM + 8, 84), wide: layoutEnds(named ? ends : [], TOP - 8, H - BOTTOM + 8, 150) };

  const path = d3line<number>().defined((i) => i >= 0).x((i) => px(xs[i]!.f * 1000));
  const draw = (s: string) => path.y((i) => px(yOf(grid.get(s, i)!)))(xs.map((_, i) => (grid.get(s, i) === null ? -1 : i))) ?? "";
  const lastTick = xs.length ? textWidth(xs.at(-1)!.label, { size: TICK }) / 2 : 0, firstTick = xs.length ? textWidth(xs[0]!.label, { size: TICK }) / 2 : 0;

  const summary = props.summary ?? describe(all, shown, grid, fmt) + (annotations?.length ? ` Notes: ${annotations.map((a) => `${a.x}, ${a.text}`).join("; ")}.` : "");
  const nav = {
    crosshair: true, count: shown.length ? xs.length : 0,
    at: (i: number) => {
      const rows = shown.flatMap((s) => { const v = grid.get(s, i); return v === null ? [] : [{ s, v }]; }).sort((a, b) => b.v - a.v);
      const top = rows.length ? Math.min(...rows.map((r) => yOf(r.v))) : TOP;
      const facts = rows.slice(0, 10).map((r) => ({ label: r.s || "Value", value: fmt(r.v), color: r.s ? color(r.s) : undefined, strong: pick.any && pick.on(r.s) }));
      return { f: xs[i]!.f, y: top, tip: { title: xs[i]!.label, ...(rows.length === 1 && !rows[0]!.s ? { figure: fmt(rows[0]!.v) } : { facts }), hint: rows.length > 10 ? `and ${rows.length - 10} more` : undefined } };
    },
    locate: (f: number, _y: number, width: number) => (f < -12 / width || f > 1 + 12 / width ? null : nearestX(xs, f)),
    // a click picks the line nearest the pointer; Enter picks the highest one
    select: pick.toggle && ((i: number, at?: number) => {
      const near = shown.flatMap((s) => { const v = grid.get(s, i); return v === null ? [] : [{ s, d: at === undefined ? yOf(v) : Math.abs(yOf(v) - at) }]; }).sort((a, b) => a.d - b.d)[0];
      if (near?.s) pick.toggle!(near.s);
    }),
  };

  const notes = (w: number) => planNotes({ w, H, references: references ?? [], annotations: annotations ?? [], xs, grid, shown, yOf });

  const plot = (
    <ChartBox moveOn={[data, H, shown.join("\u0000"), domain?.join()]}>
      <Variants>{(kind) => {
        const { placed, room } = laid[kind];
        return (
          <Canvas name={chartName(props, `Line chart of ${y} by ${x}`)} summary={summary} height={H} nav={nav}
            ml={Math.ceil(Math.max(yAxisRoom(tickText), firstTick))} mr={Math.ceil(Math.max(room, lastTick, 6))}>
            {(active) => (
              <>
                <YAxis ticks={ticks} labels={tickText} y={yOf} />
                <XTicks ticks={xs} y={H - BOTTOM} at={compact && xs.length > 1 ? [0, xs.length - 1] : undefined} />
                {references?.map((r, i) => (r.y !== undefined
                  ? <line key={i} className="ub-reference" x1="0%" x2="100%" y1={px(yOf(r.y))} y2={px(yOf(r.y))} />
                  : <line key={i} className="ub-reference" x1={pct(xAt(xs, r.x))} x2={pct(xAt(xs, r.x))} y1={TOP} y2={H - BOTTOM} />))}
                {active !== null && <line className="ub-crosshair" x1={pct(xs[active]!.f)} x2={pct(xs[active]!.f)} y1={TOP} y2={H - BOTTOM} />}
                <Stretch height={H}>{order.map((s) => <path key={s} className="ub-series-line" data-series={s} d={draw(s)} style={{ stroke: paint(s) }} />)}</Stretch>
                {order.map((s) => { const i = last(s); return i < 0 ? null : <circle key={s} className="ub-dot" cx={pct(xs[i]!.f)} cy={px(yOf(grid.get(s, i)!))} r={3.5} style={{ fill: paint(s) }} />; })}
                {active !== null && order.map((s) => { const v = grid.get(s, active); return v === null ? null : <circle key={s} className="ub-dot" data-active="" cx={pct(xs[active]!.f)} cy={px(yOf(v))} r={4.5} style={{ fill: paint(s) }} />; })}
                {!!(references?.length || annotations?.length) && (
                  <Tiers plan={notes}>{(all) => all.map((n) => (
                    <g key={n.key}>
                      {n.lead && <At f={n.f}><path className="ub-note-lead" d={`M0 ${n.lead[0]}L${n.lead[1]} ${n.lead[2]}`} /></At>}
                      <Label f={n.f} dx={n.dx} y={n.y} lines={n.lines} anchor="middle" halo quiet={!n.lead} />
                    </g>
                  ))}</Tiers>
                )}
                <EndLabels placed={placed} />
              </>
            )}
          </Canvas>
        );
      }}</Variants>
    </ChartBox>
  );
  return (
    <Framed props={props} parts={{
      items: all.filter(Boolean).map((s) => ({ id: s, color: color(s), shape: "line" as const, value: last(s) < 0 ? undefined : grid.get(s, last(s))! })),
      needed: all.length > 1 && (!named || laid.narrow.dropped.length > 0 || hidden.length > 0),
      hidden, onHidden: setHidden,
      table: gridTable(all, shown, grid, x, y, format),
    }}>{plot}</Framed>
  );
}

const xAt = (xs: SeriesModel["xs"], x: string | number | undefined): number => xs.find((p) => p.key === str(x))?.f ?? (typeof x === "number" && xs.length > 1 ? Math.min(1, Math.max(0, (x - Number(xs[0]!.key)) / (Number(xs.at(-1)!.key) - Number(xs[0]!.key)))) : 0);

/** One row per x, one column per series. */
export function gridTable(all: string[], shown: string[], grid: SeriesModel, x: string, y: string, format: FormatSpec | undefined) {
  const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
  return {
    columns: [{ key: "x", label: cap(x) }, ...shown.map((s) => ({ key: `s${all.indexOf(s)}`, label: s || cap(y), format: format ?? { kind: "number" as const } }))],
    rows: grid.xs.map((p, i) => Object.fromEntries([["x", p.label], ...shown.map((s) => [`s${all.indexOf(s)}`, grid.get(s, i)])])),
  };
}

export function describe(all: string[], shown: string[], grid: SeriesModel, fmt: (v: number) => string): string {
  const { xs } = grid;
  if (!xs.length || !shown.length) return "Nothing to show.";
  const first = xs[0]!.label, end = xs.length - 1;
  const now = shown.flatMap((s) => { const v = grid.get(s, end); return v === null ? [] : [{ s, v, was: grid.get(s, 0) }]; }).sort((a, b) => b.v - a.v);
  if (!all[0]) return `${first} to ${xs[end]!.label}: from ${now[0]?.was == null ? "–" : fmt(now[0].was)} to ${now[0] ? fmt(now[0].v) : "–"}.`;
  return `${shown.length} series, ${first} to ${xs[end]!.label}. In ${xs[end]!.label}: ${listed(now.slice(0, 5).map((r) => `${r.s} ${fmt(r.v)}${r.was == null ? "" : ` (from ${fmt(r.was)})`}`))}${now.length > 5 ? `, and ${now.length - 5} more` : ""}.`;
}

interface Note { key: string; f: number; dx: number; y: number; lines: string[]; lead?: [number, number, number] }
/** Puts reference names and annotations where they cover the least, never on each other. */
function planNotes({ w, H, references, annotations, xs, grid, shown, yOf }: { w: number; H: number; references: Reference[]; annotations: Annotation[]; xs: SeriesModel["xs"]; grid: SeriesModel; shown: string[]; yOf: (v: number) => number }): Note[] {
  interface Spot { box: Box; note: Note }
  const spot = (key: string, f: number, cx: number, cy: number, lines: string[], from?: number): Spot => {
    const tw = Math.max(...lines.map((l) => textWidth(l, { size: TEXT }))) + 4, h = lines.length * LINE;
    const x = Math.min(w - tw / 2, Math.max(tw / 2, cx));
    const dx = px(x - f * w);
    // the leader leaves the point and stops at the nearer edge of the text
    const lead = from === undefined ? undefined : ([px(from + (cy < from ? -6 : 6)), px(Math.max(-tw / 2 + 6 + dx, Math.min(tw / 2 - 6 + dx, 0))), px(cy < from ? cy + h / 2 + 2 : cy - h / 2 - 2)] as [number, number, number]);
    return { box: { x0: x - tw / 2, x1: x + tw / 2, y0: cy - h / 2, y1: cy + h / 2 }, note: { key, f, dx, y: px(cy), lines, lead } };
  };
  const spots: Spot[][] = [
    ...references.map((r, i) => {
      const key = `r${i}`, one = [r.label];
      const tw = textWidth(r.label) + 4;
      if (r.y !== undefined) { const y = yOf(r.y); return [y - 9, y + 9].flatMap((cy) => [spot(key, 0, tw / 2 + 4, cy, one), spot(key, 0, w - tw / 2 - 4, cy, one), spot(key, 0, w / 2, cy, one)]); }
      const f = xAt(xs, r.x);
      const two = wrap(r.label, 76, 3);
      return [one, ...(two && two.length > 1 ? [two] : [])].flatMap((ls) => {
        const half = Math.max(...ls.map((l) => textWidth(l))) / 2 + 7, h = (ls.length * LINE) / 2;
        return [TOP + h, TOP + 18 + h, H - BOTTOM - h - 3].flatMap((cy) => [spot(key, f, f * w + half, cy, ls), spot(key, f, f * w - half, cy, ls)]);
      }).filter((s) => s.box.x0 >= f * w || s.box.x1 <= f * w);
    }),
    ...annotations.map((a, i) => {
      const at = xs.findIndex((p) => p.key === str(a.x)), who = a.series ?? shown[0]!;
      const v = at < 0 || !shown.includes(who) ? null : grid.get(who, at);
      if (v === null) return [];
      const f = xs[at]!.f, y = yOf(v);
      return [150, 96].flatMap((max) => {
        const lines = wrap(a.text, Math.min(max, w), 4);
        if (!lines) return [];
        const h = lines.length * LINE;
        return [22, 40, 64, 90].flatMap((gap) => [y - gap - h / 2, y + gap + h / 2].flatMap((cy) => [0, -50, 50].map((shift) => spot(`a${i}`, f, f * w + shift, cy, lines, y))));
      });
    }),
  ];
  const marks = shown.flatMap((s) => xs.slice(1).flatMap((p, i) => {
    const a = grid.get(s, i), b = grid.get(s, i + 1);
    if (a === null || b === null) return [];
    return [0, 0.2, 0.4, 0.6, 0.8, 1].map((t) => ({ x: (xs[i]!.f + (p.f - xs[i]!.f) * t) * w, y: yOf(a + (b - a) * t), r: 2 }));
  })).concat(references.flatMap((r) => (r.x === undefined ? [] : Array.from({ length: 24 }, (_, k) => ({ x: xAt(xs, r.x) * w, y: TOP + (k * (H - BOTTOM - TOP)) / 23, r: 5 })))));
  return placeLabels(spots.map((s) => s.map((c) => c.box)), marks, { x0: -0.5, x1: w + 0.5, y0: 0, y1: H - BOTTOM }).flatMap((c, i) => (c < 0 ? [] : [spots[i]![c]!.note]));
}
