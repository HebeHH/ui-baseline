// Small stand-in figures for the layout and scrollytelling test pages. The library's own charts live in src/charts.
import "ui-baseline/css/legend.css";
import "ui-baseline/css/chart.css";
import { useShared } from "ui-baseline/state";
import { fill } from "ui-baseline/lib/chart-theme";
import { money, share } from "ui-baseline/lib/format";

export interface Row { label: string; value: number }
const sgd = (v: number) => money(v, { symbol: "S$" });

/** Bars as an SVG that stretches to its box, so a layout can be seen giving a figure its height. */
export function Bars({ rows, highlight = [], label, width = 640, rowHeight = 24, labelWidth = 200, max = Math.max(...rows.map((r) => r.value)) }: { rows: Row[]; highlight?: string[]; label: string; width?: number; rowHeight?: number; labelWidth?: number; /** Give two figures the same one to compare them. */ max?: number }) {
  const span = width - labelWidth - 56;
  return (
    <svg className="ub-chart" viewBox={`0 0 ${width} ${rows.length * rowHeight}`} role="img" aria-label={label} style={{ width: "100%", height: "auto" }}>
      {rows.map((r, i) => (
        <g key={r.label} transform={`translate(0 ${i * rowHeight})`}>
          <text className="ub-label" x={labelWidth - 8} y={rowHeight / 2} dominantBaseline="central" textAnchor="end">{r.label}</text>
          <rect className="ub-bar" x={labelWidth} y={3} height={rowHeight - 6} width={Math.max(1, (r.value / max) * span)} style={{ fill: !highlight.length || highlight.includes(r.label) ? "var(--color-series-1)" : "var(--color-chart-context)" }} />
          <text className="ub-value" x={labelWidth + Math.max(1, (r.value / max) * span) + 6} y={rowHeight / 2} dominantBaseline="central">{sgd(r.value)}</text>
        </g>
      ))}
    </svg>
  );
}

const COLS = 16, CELL = 20;
/** One square per billion. The biggest remainders round up, so the squares always add to the rounded total. */
function squares(rows: Row[]): number[] {
  const total = Math.round(rows.reduce((s, r) => s + r.value, 0));
  const counts = rows.map((r) => Math.floor(r.value));
  const byRemainder = rows.map((r, i) => [r.value % 1, i] as const).sort((a, b) => b[0] - a[0]);
  for (let k = 0, left = total - counts.reduce((s, c) => s + c, 0); k < left; k++) counts[byRemainder[k]![1]]!++;
  return counts.flatMap((c, i) => Array<number>(c).fill(i));
}

export interface WaffleStep { /** Rows to colour. Empty means all of them, in one colour. */ show: string[]; caption: string }
interface WaffleProps { rows: Row[]; steps: WaffleStep[]; /** The Scrolly's bind. Without it the figure stays on `at`. */ bind?: string; at?: number }

/** Reads the step from shared state and knows nothing about scrolling: a slider bound to the same name would drive it too. */
export function Waffle({ rows, steps, bind, at = 0 }: WaffleProps) {
  const [shared] = useShared<number>(bind ? `${bind}.step` : "waffle.static", { initial: at });
  const { show, caption } = steps[Math.min(steps.length - 1, Math.max(0, bind ? shared ?? at : at))]!;
  const cells = squares(rows);
  const one = !show.length || show.length > 8; // past eight colours nobody can match them to a legend
  const colour = (i: number) => (!show.length || (one && show.includes(rows[i]!.label)) ? fill(0) : show.includes(rows[i]!.label) ? fill(show.indexOf(rows[i]!.label)) : "var(--color-chart-context)");
  const lines = Math.ceil(cells.length / COLS);
  const shown = show.length ? rows.filter((r) => show.includes(r.label)) : rows;
  const sum = shown.reduce((s, r) => s + r.value, 0), all = rows.reduce((s, r) => s + r.value, 0);
  return (
    <figure className="demo-waffle">
      <figcaption><strong>{sgd(sum)}</strong><span>{caption}{show.length > 0 && `, ${share(sum, all)} of the total`}</span></figcaption>
      <svg className="ub-chart" viewBox={`0 0 ${COLS * CELL} ${lines * CELL}`} role="img" aria-label={`${caption}: ${sgd(sum)}. One square is S$1bn.`}>
        {cells.map((row, i) => <rect key={i} x={(i % COLS) * CELL + 1} y={Math.floor(i / COLS) * CELL + 1} width={CELL - 2} height={CELL - 2} style={{ fill: colour(row) }} />)}
      </svg>
      <div className="ub-legend">{!one && show.map((name, i) => <span className="ub-legend-item" key={name}><span className="ub-swatch" style={{ background: fill(i) }} />{name}</span>)}{one && <span className="ub-legend-item"><span className="ub-swatch" style={{ background: fill(0) }} />One square is S$1bn</span>}</div>
    </figure>
  );
}
