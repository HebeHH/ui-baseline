// The scrollytelling page's own figure. The library's charts live in src/charts.
import "ui-baseline/css/legend.css";
import "ui-baseline/css/card.css";
import { useLayoutEffect, useRef, useState } from "react";
import { useShared } from "ui-baseline/state";
import { fill } from "ui-baseline/lib/chart-theme";
import { money, share } from "ui-baseline/lib/format";

export interface Row { label: string; value: number }
const sgd = (v: number) => money(v, { symbol: "S$" });

const CELL = 20, ACROSS = 16;
/** Squares per row that make them biggest in this box, so a short, wide one doesn't leave them tiny in a corner. */
function bestAcross(n: number, w: number, h: number): number {
  let best = ACROSS, size = 0;
  for (const cols of [10, 12, 14, 16, 18, 20, 24, 28, 32, 40]) {
    const s = Math.min(w / cols, h / Math.ceil(n / cols));
    if (s > size) { size = s; best = cols; }
  }
  return best;
}
/** One square per billion. The biggest remainders round up, so the squares always add to the rounded total. */
function squares(rows: Row[]): number[] {
  const total = Math.round(rows.reduce((s, r) => s + r.value, 0));
  const counts = rows.map((r) => Math.floor(r.value));
  const byRemainder = rows.map((r, i) => [r.value % 1, i] as const).sort((a, b) => b[0] - a[0]);
  for (let k = 0, left = total - counts.reduce((s, c) => s + c, 0); k < left; k++) counts[byRemainder[k]![1]]!++;
  return counts.flatMap((c, i) => Array<number>(c).fill(i));
}

export interface WaffleStep { /** Rows to colour. Empty means all of them, in one colour. */ show: string[]; caption: string }
interface WaffleProps { rows: Row[]; steps: WaffleStep[]; /** Colour slot by name. */ colors?: Record<string, number>; /** The Scrolly's bind. Without it the figure stays on `at`. */ bind?: string; at?: number }

/** Reads the step from shared state and knows nothing about scrolling: a slider bound to the same name would drive it too. */
export function Waffle({ rows, steps, colors, bind, at = 0 }: WaffleProps) {
  const [shared] = useShared<number>(bind ? `${bind}.step` : "waffle.static", { initial: at });
  const step = Math.min(steps.length - 1, Math.max(0, bind ? shared ?? at : at));
  const cells = squares(rows), count = cells.length, all = rows.reduce((s, r) => s + r.value, 0);
  const box = useRef<HTMLDivElement>(null), [cols, setCols] = useState(ACROSS);
  useLayoutEffect(() => {
    const el = box.current;
    if (!el) return;
    const read = () => { if (el.clientWidth && el.clientHeight) setCols(bestAcross(count, el.clientWidth, el.clientHeight)); };
    read();
    const ro = new ResizeObserver(read);
    ro.observe(el);
    return () => ro.disconnect();
  }, [count]);

  // past eight colours nobody can match them to a key, so a long list is one colour
  const plain = (s: WaffleStep) => !s.show.length || s.show.length > 8;
  const slot = (s: WaffleStep, name: string) => (plain(s) ? 0 : colors?.[name] ?? s.show.indexOf(name));
  const colour = (s: WaffleStep, name: string) => (!s.show.length || s.show.includes(name) ? fill(slot(s, name)) : "var(--color-chart-context)");
  const sum = (s: WaffleStep) => rows.filter((r) => !s.show.length || s.show.includes(r.label)).reduce((t, r) => t + r.value, 0);
  const now = steps[step]!, lines = Math.ceil(count / cols);
  return (
    <figure className="demo-waffle">
      {/* every step's words are here, one on top of the other, so the tallest sets the height and the squares never move */}
      <figcaption>
        {steps.map((s, i) => (
          <div key={i} aria-hidden={i !== step} data-on={i === step ? "" : undefined}>
            <p><strong>{sgd(sum(s))}</strong> <span>{s.caption}{s.show.length > 0 && `, ${share(sum(s), all)} of the total`}</span></p>
            <div className="ub-legend"><ul className="ub-legend-items">
              {plain(s) ? <li className="ub-legend-item"><span className="ub-swatch" style={{ background: fill(0) }} />One square is S$1bn</li>
                : s.show.map((name) => <li className="ub-legend-item" key={name}><span className="ub-swatch" style={{ background: fill(slot(s, name)) }} />{name}</li>)}
            </ul></div>
          </div>
        ))}
      </figcaption>
      <div ref={box} className="demo-waffle-box">
        <svg viewBox={`0 0 ${cols * CELL} ${lines * CELL}`} preserveAspectRatio="xMinYMin meet" role="img" aria-label={`${now.caption}: ${sgd(sum(now))}. One square is S$1bn.`}>
          {cells.map((row, i) => <rect key={i} x={(i % cols) * CELL} y={Math.floor(i / cols) * CELL} width={CELL - 2} height={CELL - 2} style={{ fill: colour(now, rows[row]!.label) }} />)}
        </svg>
      </div>
    </figure>
  );
}
