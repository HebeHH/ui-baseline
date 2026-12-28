import { useContext, type ReactNode } from "react";
import { formatter, type FormatSpec } from "../lib/format.js";
import { clip, declutter, LINE, pct, px, TEXT, textWidth, thin, TICK, tickLabels, type TextStyle, type Tick, wrap } from "./geometry.js";
import { PlotContext, Tiers } from "./plot.js";

/** One line of a label: a name, a figure, or both on one line. */
export type LabelLine = string | { text?: string; value: string };
const FIGURE_GAP = 5;
export const lineWidth = (l: LabelLine, style?: TextStyle): number => (typeof l === "string" ? textWidth(l, style) : (l.text ? textWidth(l.text, style) + FIGURE_GAP : 0) + textWidth(l.value, { size: style?.size, face: "data" }));

export interface LabelProps {
  /** Across: share of the plot's width. */
  f: number;
  /** Down: px. */
  y: number;
  dx?: number;
  lines: LabelLine[];
  anchor?: "start" | "middle" | "end";
  /** Which part of the block sits at y. */
  at?: "middle" | "top" | "bottom";
  className?: string;
  size?: number;
  /** Outlined in the ground colour, so it reads over marks. */
  halo?: boolean;
  /** On a filled mark: uses the ink made for that. */
  onFill?: boolean;
  quiet?: boolean;
}
/**
 * Text at a point. Before the width is known it is placed by percentage; after, by
 * a transform, which can glide when the data changes (an SVG x attribute can't).
 */
export function Label({ f, y, dx = 0, lines, anchor = "start", at = "middle", className = "ub-label", size = TEXT, halo, onFill, quiet }: LabelProps) {
  const { width } = useContext(PlotContext);
  const step = size === TICK ? LINE - 1 : LINE;
  const block = (lines.length - 1) * step;
  // the baseline is 0.35em under the middle of a line
  const first = px((at === "middle" ? -block / 2 : at === "top" ? step / 2 : -block - step / 2) + size * 0.35);
  const x = width === null ? pct(f) : 0;
  const own = width === null ? y : 0;
  const body = lines.map((l, i) => {
    const pos = { x, dx: px(dx), y: px(own + first + i * step) };
    if (typeof l === "string") return <tspan key={i} {...pos}>{l}</tspan>;
    return <tspan key={i} {...pos}>{l.text}<tspan className="ub-value" dx={l.text ? FIGURE_GAP : undefined}>{l.value}</tspan></tspan>;
  });
  return (
    <text className={className} textAnchor={anchor === "start" ? undefined : anchor} data-halo={halo ? "" : undefined} data-on-fill={onFill ? "" : undefined} data-quiet={quiet ? "" : undefined}
      style={width === null ? undefined : { transform: `translate(${px(f * width)}px, ${px(y)}px)` }}>{body}</text>
  );
}

/** Room for paths: 1000 units across, stretched to the plot; px down. Strokes keep their width (chart.css). */
export function Stretch({ children, height }: { children: ReactNode; height: number }) {
  return <svg className="ub-chart-stretch" viewBox={`0 0 1000 ${height}`} preserveAspectRatio="none">{children}</svg>;
}
/** An origin at a share of the width, with px coordinates inside. */
export const At = ({ f, children }: { f: number; children: ReactNode }) => <svg className="ub-chart-at" x={pct(f)}>{children}</svg>;

/** A tick's text, plus the format it came from. */
export const ticksFor = (ticks: number[], format: FormatSpec | undefined): string[] => tickLabels(ticks, formatter(format));
/** Room the y axis needs left of the plot. */
export const yAxisRoom = (labels: string[]): number => Math.ceil(Math.max(0, ...labels.map((l) => textWidth(l, { size: TICK })))) + 8;

/** Horizontal gridlines with their values to the left. The zero line is an axis, the rest are grid. */
export function YAxis({ ticks, labels, y }: { ticks: number[]; labels: string[]; y: (v: number) => number }) {
  return (
    <g>
      {ticks.map((t, i) => (
        <g key={t} className={t === 0 ? "ub-axis" : "ub-gridline"}>
          <line x1="0%" x2="100%" y1={px(y(t))} y2={px(y(t))} />
          <Label className="ub-tick" size={TICK} f={0} dx={-8} y={px(y(t))} anchor="end" lines={[labels[i]!]} />
        </g>
      ))}
    </g>
  );
}

/** Labels under the plot, as many as fit; a short mark for each point that has one. */
export function XTicks({ ticks, y, at, marks = true }: { ticks: Tick[]; y: number; /** Show only these, whatever fits. */ at?: number[]; marks?: boolean }) {
  return (
    <Tiers plan={(w) => at ?? thin(ticks, w)}>
      {(on) => on.map((i) => {
        const t = ticks[i]!;
        return (
          <g key={i} className="ub-axis">
            {marks && <line x1={pct(t.f)} x2={pct(t.f)} y1={y} y2={y + 4} />}
            <Label className="ub-tick" size={TICK} f={t.f} y={y + 6} at="top" anchor="middle" lines={[t.label]} />
          </g>
        );
      })}
    </Tiers>
  );
}


export interface EndLabel { id: string; text: string; value?: string; /** Where the mark ends, px down. */ y: number; /** Higher stays when there isn't room for all. */ rank: number; color: string; quiet?: boolean }
export interface PlacedEnd extends EndLabel { lines: LabelLine[]; /** Where the label's middle goes, px down. */ at: number }
const LEAD = 14;
/** Wraps end labels, slides them apart and works out the right margin they need. Labels that don't fit come back in `dropped`. */
export function layoutEnds(items: EndLabel[], top: number, bottom: number, maxText: number, most = 3): { placed: PlacedEnd[]; dropped: string[]; room: number } {
  const lines = items.map((it): LabelLine[] => {
    const text = wrap(it.text, maxText, 2) ?? wrap(it.text, maxText, most) ?? clip(it.text, maxText, 2);
    if (!it.value) return text;
    const last = { text: text.at(-1)!, value: it.value };
    return lineWidth(last) <= maxText ? [...text.slice(0, -1), last] : [...text, { value: it.value }];
  });
  const at = declutter(items.map((it, i) => ({ y: it.y, h: lines[i]!.length * LINE + 3, rank: it.rank })), top, bottom);
  // whole names over three lines if every label still fits, else shortened to two, else some go
  if (most > 2 && at.includes(null)) return layoutEnds(items, top, bottom, maxText, 2);
  const placed = items.flatMap((it, i) => (at[i] === null ? [] : [{ ...it, lines: lines[i]!, at: at[i]! }]));
  return { placed, dropped: items.filter((_, i) => at[i] === null).map((it) => it.id), room: placed.length ? Math.ceil(Math.max(...placed.flatMap((p) => p.lines.map((l) => lineWidth(l))))) + LEAD + 2 : 0 };
}
/** Names at the right hand end of lines and areas, each tied to its mark by a short line in the mark's colour. */
export function EndLabels({ placed }: { placed: PlacedEnd[] }) {
  return (
    <g>
      {placed.map((p) => (
        <g key={p.id} data-quiet={p.quiet ? "" : undefined}>
          <At f={1}><path className="ub-chart-lead" d={`M3 ${px(p.y)}L${LEAD - 3} ${px(p.at)}`} style={{ stroke: p.color }} /></At>
          <Label f={1} dx={LEAD} y={px(p.at)} lines={p.lines} quiet={p.quiet} />
        </g>
      ))}
    </g>
  );
}
