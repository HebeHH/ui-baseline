import { useContext, type ReactNode } from "react";
import { scaleLinear } from "d3-scale";
import { formatter } from "../lib/format.js";
import { Label, ticksFor, YAxis, yAxisRoom } from "./axis.js";
import type { TipContent } from "./datatip.js";
import { ExpandedHeight } from "./frame.js";
import { clip, distinct, LINE, num, pct, px, str, textWidth, thin, TICK, TIERS, wrap } from "./geometry.js";
import { Canvas, ChartBox, chartName, type ChartProps, CONTEXT, Framed, listed, painter, Tiers, useSelection, useShown, Variants } from "./plot.js";

export interface BarChartProps extends ChartProps {
  /** Field with the name of each bar. */
  label: string;
  /** Field with its figure. */
  value: string;
  /** Field that splits each bar into parts. */
  series?: string;
  /** With `series`: parts end to end, or side by side. */
  layout?: "stacked" | "grouped";
  /** Field that colours whole bars, such as the sector a ministry belongs to. */
  colorBy?: string;
  /** Default horizontal, which has room for real names. Vertical suits a few short ones, or years. */
  orientation?: "horizontal" | "vertical";
  /** Default: largest first when horizontal, the data's own order when vertical. */
  sort?: "desc" | "asc" | "none";
  /** Keep this many and add the rest up in one bar. */
  limit?: number;
  /** Figures at the end of the bars (default), inside them where they fit, or none. */
  values?: "beside" | "inside" | "none";
  /** Vertical only. A horizontal chart is as tall as its bars need. */
  height?: number;
  /** Thickness of a horizontal bar, in px. */
  barSize?: number;
  /** Fixes the scale, so several charts can share one. It always includes 0. */
  domain?: [number, number];
  compact?: boolean;
}
export interface Part { s: string; v: number; a: number; b: number }
interface Bar { name: string; group: string; parts: Part[]; total: number; hi: number; lo: number }

/** Amounts by name. Always from zero. */
export function BarChart(props: BarChartProps) {
  const { data, label, value, series, layout = "stacked", colorBy, orientation = "horizontal", limit, format, domain, colors } = props;
  const sort = props.sort ?? (orientation === "horizontal" ? "desc" : "none");
  const fmt = formatter(format);
  const kinds = distinct(data, series ?? colorBy);
  const { shown, hidden, setHidden } = useShown(props, kinds);
  const pick = useSelection(props, [...new Set([...kinds.filter(Boolean), ...distinct(data, label)])]);
  const color = painter(kinds, colors, "fill", pick.list);
  const rows = data.filter((r) => !(series ?? colorBy) || shown.includes(str(r[series ?? colorBy!])));

  let bars: Bar[] = distinct(rows, label).map((name) => {
    const mine = rows.filter((r) => str(r[label]) === name);
    const vals = series ? shown.map((s) => ({ s, v: mine.filter((r) => str(r[series]) === s).reduce((t, r) => t + (num(r[value]) ?? 0), 0) })) : [{ s: "", v: mine.reduce((t, r) => t + (num(r[value]) ?? 0), 0) }];
    return build(name, colorBy ? str(mine[0]![colorBy]) : "", vals, layout);
  });
  if (sort !== "none") bars.sort((a, b) => (sort === "desc" ? b.total - a.total : a.total - b.total));
  if (limit && bars.length > limit + 1) {
    const rest = bars.slice(limit);
    const sums = (series ? shown : [""]).map((s, k) => ({ s, v: rest.reduce((t, b) => t + b.parts[k]!.v, 0) }));
    bars = [...bars.slice(0, limit), build(`${rest.length} others`, "", sums, layout)];
  }
  const lo = Math.min(0, ...bars.map((b) => b.lo), ...(domain ?? [])), hi = Math.max(0, ...bars.map((b) => b.hi), ...(domain ?? [])) || (lo < 0 ? 0 : 1);

  const on = (b: Bar, p: Part) => pick.on(b.name, p.s, b.group);
  const paint = (b: Bar, p: Part) => (on(b, p) ? (series ? color(p.s) : colorBy ? (b.group ? color(b.group) : CONTEXT) : painter([""], undefined, "fill")("")) : CONTEXT);
  const split = !!series && kinds.length > 1;
  const shared: Shared = {
    props, bars, lo, hi, fmt, paint, on, split, grouped: split && layout === "grouped",
    tip: (b) => ({ kicker: b.group || undefined, swatch: b.group ? color(b.group) : undefined, title: b.name, figure: split && layout === "grouped" ? undefined : fmt(b.total),
      facts: split ? b.parts.filter((p) => p.v).toReversed().slice(0, 10).map((p) => ({ label: p.s, value: fmt(p.v), color: color(p.s), strong: pick.any && pick.on(p.s) })) : undefined }),
    select: pick.toggle && ((i) => pick.toggle!(bars[i]!.name)),
    name: chartName(props, `Bar chart of ${value} by ${label}`),
    summary: props.summary ?? (bars.length ? `${bars.length} bars. ${sort === "none" ? "" : sort === "desc" ? "Largest first: " : "Smallest first: "}${listed(bars.slice(0, 5).map((b) => `${b.name} ${fmt(b.total)}`))}${bars.length > 5 ? `, and ${bars.length - 5} more` : ""}.` : "Nothing to show."),
  };
  const plot = (
    <ChartBox moveOn={[data, hidden.join("\u0000"), shown.join("\u0000"), sort, layout, domain?.join()]}>
      {orientation === "vertical" ? <Columns {...shared} /> : <Variants>{(kind) => <Rows {...shared} kind={kind} />}</Variants>}
    </ChartBox>
  );
  return (
    <Framed props={props} parts={{
      items: kinds.filter(Boolean).map((s) => ({ id: s, color: color(s), value: bars.reduce((t, b) => t + (series ? b.parts.find((p) => p.s === s)?.v ?? 0 : b.group === s ? b.total : 0), 0) })),
      needed: kinds.length > 1, hidden, onHidden: setHidden,
      table: {
        columns: [{ key: "n", label: cap(label) }, ...(colorBy ? [{ key: "g", label: cap(colorBy) }] : []), ...(split ? shown.map((s, i) => ({ key: `s${i}`, label: s, format: format ?? NUMBER })) : []), ...(split && layout === "grouped" ? [] : [{ key: "t", label: split ? "Total" : cap(value), format: format ?? NUMBER }])],
        rows: bars.map((b) => ({ n: b.name, g: b.group, t: b.total, ...Object.fromEntries(b.parts.map((p, i) => [`s${i}`, p.v])) })),
      },
    }}>{plot}</Framed>
  );
}
const NUMBER = { kind: "number" as const };
const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

function build(name: string, group: string, vals: { s: string; v: number }[], layout: "stacked" | "grouped"): Bar {
  let up = 0, down = 0;
  const parts = vals.map(({ s, v }) => {
    if (layout === "grouped") return { s, v, a: 0, b: v };
    if (v >= 0) { up += v; return { s, v, a: up - v, b: up }; }
    down += v; return { s, v, a: down - v, b: down };
  });
  return { name, group, parts, total: vals.reduce((t, p) => t + p.v, 0), hi: Math.max(0, ...parts.map((p) => Math.max(p.a, p.b))), lo: Math.min(0, ...parts.map((p) => Math.min(p.a, p.b))) };
}

interface Shared {
  props: BarChartProps; bars: Bar[]; lo: number; hi: number; split: boolean; grouped: boolean;
  fmt: (v: number) => string; paint: (b: Bar, p: Part) => string; on: (b: Bar, p: Part) => boolean;
  tip: (b: Bar) => TipContent; select?: (i: number) => void; name: string; summary: string;
}

/* ---------- names down the side ---------- */

/** Rows with names: beside the bars where there is room, above them on a phone. Shared with the dot plot. */
export function rowLayout(names: string[], kind: "narrow" | "wide", thick: number, left: number): { ml: number; lines: string[][]; tops: number[]; marks: number[]; heights: number[]; height: number } {
  const COL = 180;
  const lines = names.map((n) => (kind === "narrow" ? clip(n, TIERS[0], 1) : clip(n, COL, 2)));
  const ml = Math.ceil(left + (kind === "narrow" ? 0 : Math.max(0, ...lines.flat().map((l) => textWidth(l))) + 10));
  const tops: number[] = [], marks: number[] = [], heights: number[] = [];
  let y = 0;
  for (const l of lines) {
    const h = kind === "narrow" ? LINE + 2 + thick + 9 : Math.max(thick + 9, l.length * LINE + 5);
    tops.push(y); heights.push(h); marks.push(kind === "narrow" ? y + LINE + 2 + thick / 2 : y + h / 2);
    y += h;
  }
  return { ml, lines, tops, marks, heights, height: y + (kind === "narrow" ? 0 : 2) };
}

function Rows({ props, bars, lo, hi, fmt, paint, on, split, grouped, tip, select, name, summary, kind }: Shared & { kind: "narrow" | "wide" }) {
  const show = props.values ?? "beside";
  const size = props.barSize ?? (grouped ? 12 : show === "inside" || split ? 18 : 14);
  const k = grouped ? bars[0]?.parts.length ?? 1 : 1;
  const thick = grouped ? k * (size + 1) - 1 : size;
  const F = (v: number) => (v - lo) / (hi - lo);
  const room = (neg: boolean) => (show === "none" ? 0 : Math.ceil(Math.max(0, ...bars.flatMap((b) => (grouped ? b.parts.map((p) => p.v) : [b.total])).filter((v) => (neg ? v < 0 : v >= 0)).map((v) => textWidth(fmt(v), { face: "data" }) + 6))));
  const { ml, lines, tops, marks, heights, height } = rowLayout(bars.map((b) => b.name), kind, thick, lo < 0 ? room(true) : 0);
  const mr = Math.max(2, room(false));
  const barY = (i: number, j: number) => px(marks[i]! - thick / 2 + (grouped ? j * (size + 1) : 0));
  return (
    <Canvas name={name} summary={summary} height={Math.ceil(height)} ml={ml} mr={mr}
      nav={{ count: bars.length, at: (i) => ({ f: F(bars[i]!.hi), y: marks[i]!, tip: tip(bars[i]!) }), locate: (_f, y) => { const i = tops.findIndex((t, n) => y >= t && y < t + heights[n]!); return i < 0 ? null : i; }, select }}>
      {(active) => (
        <>
          {bars.map((b, i) => {
            const lit = b.parts.some((p) => on(b, p));
            return (
              <g key={b.name} data-active={active === i ? "" : undefined}>
                <Label f={0} dx={-ml} y={kind === "narrow" ? tops[i]! + LINE / 2 : marks[i]!} lines={lines[i]!} quiet={!lit} />
                {b.parts.map((p, j) => p.v !== 0 && (
                  <rect key={p.s} className="ub-bar" data-quiet={on(b, p) ? undefined : ""} x={pct(F(Math.min(p.a, p.b)))} width={pct(Math.abs(p.b - p.a) / (hi - lo))} y={barY(i, j)} height={size} style={{ fill: paint(b, p) }} />
                ))}
                {show !== "none" && grouped && b.parts.map((p, j) => <Label key={p.s} className="ub-value" f={F(p.v)} dx={p.v < 0 ? -5 : 5} anchor={p.v < 0 ? "end" : "start"} y={barY(i, j) + size / 2} lines={[fmt(p.v)]} quiet={!on(b, p)} />)}
                {show === "beside" && !grouped && <Label className="ub-value" f={F(b.total < 0 ? b.lo : b.hi)} dx={b.total < 0 ? -5 : 5} anchor={b.total < 0 ? "end" : "start"} y={marks[i]!} lines={[fmt(b.total)]} quiet={!lit} />}
              </g>
            );
          })}
          {show === "inside" && !grouped && !split && (
            <Tiers plan={(w) => bars.map((b) => textWidth(fmt(b.total), { face: "data" }) + 12 <= (Math.abs(b.total) / (hi - lo)) * w)}>
              {(fits) => bars.map((b, i) => {
                const neg = b.total < 0, inside = fits[i]!, lit = on(b, b.parts[0]!);
                return <Label key={b.name} className="ub-value" onFill={inside && lit} quiet={!inside && !lit} f={F(b.total)} dx={(inside ? -5 : 5) * (neg ? -1 : 1)} anchor={inside === neg ? "start" : "end"} y={marks[i]!} lines={[fmt(b.total)]} />;
              })}
            </Tiers>
          )}
          {split && !grouped && show === "inside" && <PartValues bars={bars} fmt={fmt} on={on} span={hi - lo} at={(p) => F((p.a + p.b) / 2)} y={(i) => marks[i]!} />}
          {split && !grouped && show === "inside" && bars.map((b, i) => <Label key={b.name} className="ub-value" f={F(b.hi)} dx={5} y={marks[i]!} lines={[fmt(b.total)]} />)}
          <line className="ub-baseline" x1={pct(F(0))} x2={pct(F(0))} y1={0} y2={Math.ceil(height)} />
        </>
      )}
    </Canvas>
  );
}

/** A figure in each part of a stacked bar, only where it fits with room to spare. */
function PartValues({ bars, fmt, on, span, at, y }: { bars: Bar[]; fmt: (v: number) => string; on: Shared["on"]; span: number; at: (p: Part) => number; y: (i: number) => number }): ReactNode {
  return (
    <Tiers plan={(w) => bars.map((b) => b.parts.map((p) => textWidth(fmt(p.v), { face: "data" }) + 10 <= (Math.abs(p.v) / span) * w))}>
      {(fits) => bars.map((b, i) => b.parts.map((p, j) => fits[i]![j] && <Label key={`${b.name}${p.s}`} className="ub-value" onFill={on(b, p)} f={at(p)} y={y(i)} anchor="middle" lines={[fmt(p.v)]} />))}
    </Tiers>
  );
}

/* ---------- names along the bottom ---------- */

function Columns({ props, bars, lo, hi, fmt, paint, on, split, grouped, tip, select, name, summary }: Shared) {
  const { format, compact, height = 280 } = props;
  const H = useContext(ExpandedHeight) ?? height;
  const n = Math.max(1, bars.length), band = 1 / n, inner = compact ? 0.8 : n > 5 || grouped ? 0.72 : 0.5; // a few bars on a wide page stay bars, not blocks
  // names may wrap, so the room below is for the longest name's words (three lines at most) at every width
  const bottom = compact ? 20 : 8 + (LINE - 1) * Math.min(3, Math.max(1, ...bars.map((b) => b.name.split(/\s+/).length)));
  const tickCount = compact ? 3 : Math.max(3, Math.round(H / 64));
  const scale = scaleLinear().domain([lo, hi]);
  // one figure per column says more than an axis, when all of them fit on the narrowest screen
  const ends = bars.flatMap((b) => (grouped ? b.parts.map((p) => p.v) : [b.total]));
  const slots = grouped ? n * (bars[0]?.parts.length ?? 1) / inner : n;
  const direct = props.values !== "none" && !compact && ends.every((v) => textWidth(fmt(v), { face: "data" }) + 4 <= (TIERS[0] - 4) / slots);
  const top = direct ? 18 : 8;
  if (!props.domain && !direct) scale.nice(tickCount);
  const ticks = scale.ticks(tickCount), tickText = ticksFor(ticks, format);
  scale.range([H - bottom - (direct && lo < 0 ? 16 : 0), top]);
  const names = bars.map((b, i) => ({ f: (i + 0.5) * band, label: b.name }));
  // every name, wrapped, when they all fit; otherwise as many as fit on one line
  const plan = (w: number): { lines?: string[][]; at?: number[] } => {
    const lines = compact ? [null] : bars.map((b) => wrap(b.name, band * w - 6, 3, { size: TICK }));
    return lines.every((l) => l !== null) ? { lines } : { at: thin(names, w) };
  };
  const k = bars[0]?.parts.length ?? 1;
  const first = textWidth(bars[0]?.name ?? "", { size: TICK }) / 2, last = textWidth(bars.at(-1)?.name ?? "", { size: TICK }) / 2;
  const slack = (half: number) => Math.max(2, Math.min(40, Math.ceil(half - (band * 200) / 2)));
  return (
    <Canvas name={name} summary={summary} height={H} ml={direct ? 2 : Math.max(yAxisRoom(tickText), slack(first))} mr={slack(last)}
      nav={{ count: bars.length, at: (i) => ({ f: (i + 0.5) * band, y: scale(bars[i]!.hi), tip: tip(bars[i]!) }), locate: (f) => (f < 0 || f >= 1 ? null : Math.min(n - 1, Math.floor(f * n))), select }}>
      {(active) => (
        <>
          {!direct && <YAxis ticks={ticks} labels={tickText} y={scale} />}
          {bars.map((b, i) => (
            <g key={b.name} data-active={active === i ? "" : undefined}>
              {b.parts.map((p, j) => {
                const w = (band * inner) / (grouped ? k : 1), y0 = scale(p.a), y1 = scale(p.b);
                const f = i * band + (band * (1 - inner)) / 2 + (grouped ? j * w : 0);
                return p.v !== 0 && <rect key={p.s} className="ub-bar" data-quiet={on(b, p) ? undefined : ""} x={pct(f)} width={pct(w)} y={px(Math.min(y0, y1))} height={px(Math.abs(y0 - y1))} style={{ fill: paint(b, p) }} />;
              })}
              {direct && (grouped ? b.parts : [{ s: "", v: b.total, a: 0, b: b.total < 0 ? b.lo : b.hi }]).map((p, j) => (
                <Label key={p.s} className="ub-value" anchor="middle" f={(i + 0.5) * band + (grouped ? (j - (k - 1) / 2) * ((band * inner) / k) : 0)} y={px(scale(p.b) + (p.v < 0 ? 9 : -9))} lines={[fmt(p.v)]} quiet={!b.parts.some((q) => on(b, q))} />
              ))}
            </g>
          ))}
          <line className="ub-baseline" x1="0%" x2="100%" y1={px(scale(0))} y2={px(scale(0))} />
          <Tiers plan={plan}>
            {({ lines, at }) => (at ?? names.map((_, i) => i)).map((i) => <Label key={i} className="ub-tick" size={TICK} f={names[i]!.f} y={H - bottom + 5} at="top" anchor="middle" lines={lines?.[i] ?? [names[i]!.label]} />)}
          </Tiers>
        </>
      )}
    </Canvas>
  );
}
