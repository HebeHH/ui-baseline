// The home page's pictures. Each is drawn from the budget file on the server and has no client directive, so it is
// finished SVG and ships no script. Widths are percentages and heights fixed, so a wider window doesn't blow up the type.
import "ui-baseline/css/sankey.css";
import { hierarchy, treemap, treemapSquarify } from "d3-hierarchy";
import type { CSSProperties } from "react";
import { buildTree, fanPaths, flowPath, layoutSankey, placeLabels, type Box, type SankeyLayout } from "ui-baseline/charts/sankey-layout";
import { fill, series } from "ui-baseline/lib/chart-theme";
import { formatter } from "ui-baseline/lib/format";
import { budgetFormat, budgetNodes, budgetOpen, budgetTitles, SERIES, sectors } from "../data/budget-tree";
import { ministryDetails } from "../data/dashboard";
import { coinSteps } from "../data/story";

const money = formatter(budgetFormat), tree = buildTree(budgetNodes());
const pct = (v: number, of: number) => `${Math.round((v / of) * 1e5) / 1e3}%`;
const paint = (name: string, color?: number) => (color === undefined ? undefined : ({ [name]: fill(color) } as CSSProperties));
const OFF = 1200; // how far the money runs on past both edges, for windows wider than the page

/** The whole budget, cropped by the window: it comes in from the left edge and leaves by the right one, still dividing. */
function Flow({ layout: l, name }: { layout: SankeyLayout; name: string }) {
  const first = l.columns[0]!.col, last = l.columns.at(-1)!.col, W = l.width, H = l.height;
  const labels = placeLabels(l, { format: money, width: W, height: H });
  const tone = (b: Box) => (b.color === undefined ? "neutral" : undefined);
  return (
    <div className="front-flow" data-kind={name}>
      <div className="ub-sankey-heads">{l.columns.map((c) => <div key={c.col} className="ub-sankey-head" style={{ left: pct(c.x, W), width: pct(c.width, W) }}><strong>{c.title}</strong><span>{money(c.total)}</span></div>)}</div>
      <svg className="front-flow-chart" height={H}>
        <svg width="100%" height={H} viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none" style={{ overflow: "visible" }}>
          {l.boxes.filter((b) => b.col === first).map((b) => <rect key={b.id} className="ub-sankey-link" data-tone="neutral" x={b.x0 - OFF} width={OFF} y={b.y0} height={b.y1 - b.y0} />)}
          {l.flows.map((f) => <path key={f.id} className="ub-sankey-link" data-tone={f.color === undefined ? "neutral" : undefined} d={flowPath(f)} style={paint("--flow", f.color)} />)}
          {l.boxes.filter((b) => b.col === last).map((b) => (
            <g key={b.id} className="front-flow-on" style={paint("--flow", b.color)}>
              {b.openable ? fanPaths(b, W * 0.3, l.metrics.line).map((d, i) => <path key={i} className="ub-sankey-link" d={d} />) : <rect className="ub-sankey-link" x={b.x1} width={W * 0.3} y={b.y0} height={b.y1 - b.y0} />}
            </g>
          ))}
          {l.boxes.map((b) => <rect key={b.id} className="ub-sankey-bar" data-hub={b.col === 0 ? "" : undefined} data-tone={tone(b)} x={b.x0} width={b.x1 - b.x0} y={b.y0} height={Math.max(2, b.y1 - b.y0)} style={paint("--node", b.color)} />)}
        </svg>
        {labels.map((t) => (
          <g key={t.id} className="ub-sankey-label">
            {t.lines.map((line, i) => <text key={i} x={pct(t.x, W)} y={Math.round(line.y * 10) / 10} dominantBaseline="central">{line.parts.map((p, j) => <tspan key={p.role} data-role={p.role} dx={j ? "0.45em" : undefined}>{p.text}</tspan>)}</text>)}
          </g>
        ))}
      </svg>
    </div>
  );
}
/** Drawn twice, for a wide window and for a narrow one; CSS shows the one that fits. */
export function BudgetFlow() {
  return (
    <>
      <Flow name="wide" layout={layoutSankey(tree, { width: 1000, height: 500, open: budgetOpen, titles: budgetTitles })} />
      <Flow name="narrow" layout={layoutSankey(tree, { width: 340, height: 410, open: [], titles: budgetTitles, start: 0 })} />
    </>
  );
}

/** The story's last picture laid on its side: S$100, coloured by where it goes. */
export function Coins() {
  const { slots } = coinSteps.at(-1)!;
  return <svg viewBox="0 0 200 50">{slots.map((s, i) => <circle key={i} className="front-mark" r={4.5} cx={Math.floor(i / 5) * 10 + 5} cy={(i % 5) * 10 + 5} style={{ fill: fill(s) }} />)}</svg>;
}

/** The dashboard's lead: ministries inside their sectors. */
export function Blocks() {
  const W = 260, H = 132;
  type Item = { value: number; sector: string; kids?: Item[] };
  const root = hierarchy<Item>({ value: 0, sector: "", kids: sectors.map((s) => ({ value: 0, sector: s.id, kids: s.parts.map((p) => ({ value: p.value, sector: s.id })) })) }, (d) => d.kids).sum((d) => (d.kids ? 0 : d.value)).sort((a, b) => (b.value ?? 0) - (a.value ?? 0));
  const tiles = treemap<Item>().size([W, H]).tile(treemapSquarify.ratio(1.2))(root).leaves();
  return <svg height={H}>{tiles.map((t, i) => <rect key={i} className="front-mark" x={pct(t.x0, W)} y={t.y0} width={pct(t.x1 - t.x0, W)} height={t.y1 - t.y0} style={{ fill: fill(SERIES[t.data.sector]!) }} />)}</svg>;
}

/** The comparison: the biggest programmes of two ministries, back to back on one scale. */
export function Pair({ a, b }: { a: string; b: string }) {
  const rows = 6, H = 132, head = 20, step = (H - head) / rows;
  const [left, right] = [a, b].map((n) => ministryDetails.find((m) => m.name === n)!.programmes.slice(0, rows).map((p) => p[1])) as [number[], number[]];
  // the axis stands where both longest bars just fit
  const long = [left[0]!, right[0]!], axis = long[0]! / (long[0]! + long[1]!), at = (v: number) => (v / (long[0]! + long[1]!)) * 100;
  const mid = Math.min(0.68, Math.max(0.32, axis)), k = Math.min(mid / axis, (1 - mid) / (1 - axis));
  return (
    <svg height={H} className="front-pair">
      <text x={`${mid * 100}%`} dx="-0.5em" y={head * 0.6} textAnchor="end">{a}</text><text x={`${mid * 100}%`} dx="0.5em" y={head * 0.6}>{b}</text>
      {left.map((v, i) => <rect key={`a${i}`} className="front-mark" x={`${mid * 100 - at(v) * k}%`} width={`${at(v) * k}%`} y={head + i * step} height={step * 0.72} style={{ fill: series(6) }} />)}
      {right.map((v, i) => <rect key={`b${i}`} className="front-mark" x={`${mid * 100}%`} width={`${at(v) * k}%`} y={head + i * step} height={step * 0.72} style={{ fill: series(7) }} />)}
      <line x1={`${mid * 100}%`} x2={`${mid * 100}%`} y1={0} y2={H} />
    </svg>
  );
}
