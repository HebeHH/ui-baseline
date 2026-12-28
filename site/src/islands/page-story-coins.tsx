// A hundred coins that sort themselves. It is handed steps as data and reads which one from shared state,
// so it knows nothing about budgets or about scrolling: a slider bound to the same name would drive it too.
import "ui-baseline/css/legend.css";
import "ui-baseline/css/card.css";
import { useLayoutEffect, useMemo, useRef, useState, type CSSProperties } from "react";
import { fill } from "ui-baseline/lib/chart-theme";
import { useShared } from "ui-baseline/state";

export interface CoinGroup { label: string; /** For narrow screens. */ short?: string; value: string; /** Which coins, by index. */ coins: number[] }
export interface CoinStep {
  /**
   * block     all of them in a square
   * bands     the same square, with each group named beside its rows
   * rows      a line of coins per group
   * clusters  a pile of coins per group, three across
   */
  as: "block" | "bands" | "rows" | "clusters";
  /** A big number before the caption. Leave it out when a row already says it. */
  figure?: string;
  caption: string;
  /** The groups this step is about, by label. The others step back. */
  lit?: string[];
  /** One line under the field, or a colour key. */
  note?: string;
  key?: { label: string; slot: number }[];
  groups: CoinGroup[];
  /** Coins that aren't in the rows: the same size, in grey under them. */
  rest?: CoinGroup;
  /** Colour slot of each coin; −1 is grey. */
  slots: number[];
}
export interface CoinFieldProps { steps: CoinStep[]; /** The Scrolly's bind. */ bind: string }

type Spot = [x: number, y: number, r: number];
interface Tag { group: CoinGroup; x: number; y: number; w: number; h: number; as: "row" | "pile" | "rest" }
export interface Plan { spots: Spot[]; tags: Tag[] }
const SERVER = { w: 860, h: 660 };
const BIGGEST = 64; // past this a coin stops looking like one of a hundred
const range = (a: number, b: number) => Array.from({ length: b - a + 1 }, (_, i) => a + i);
/** The option with the biggest coin. */
const best = (options: number[], size: (n: number) => number) => options.reduce((a, b) => (size(b) > size(a) + 0.01 ? b : a));

/** Everything about rows of coins `d` wide, or null when they don't fit the box. */
function rowsOf(step: CoinStep, w: number, h: number, d: number) {
  const narrow = w < 560, name = narrow ? Math.round(w * 0.46) : Math.min(300, Math.round(w * 0.38)), gap = narrow ? 8 : 16, n = step.groups.length;
  const across = Math.floor((w - name - gap) / d), most = Math.max(...step.groups.map((g) => g.coins.length));
  if (across < 1) return null;
  const lines = Math.ceil(most / across), text = narrow ? 14 : 20;
  const rest = step.rest ? { across: Math.floor(w / d), title: narrow ? 22 : 30, gap: narrow ? 6 : 16, high: Math.ceil(step.rest.coins.length / Math.floor(w / d)) * d } : null;
  const under = rest ? rest.title + rest.gap + rest.high : 0, least = Math.max(text, lines * d * 1.12);
  if (n * least + under > h) return null;
  // rows open up when there is room, but not so far that they stop reading as a list. Above a rest block, which stands
  // at the bottom, they share all the space there is
  return { name, gap, lines, rest, row: rest && h < Infinity ? (h - under) / n : Math.min((h - under) / n, lines * d * 1.12 + (narrow ? 10 : 28)) };
}
/**
 * How big the coins of a step made of rows are: the biggest that fits every such step, so S$1 doesn't change size
 * from one to the next. The steps that look inside one group and leave the rest under it have fewer rows, and one
 * bigger size of their own.
 */
export function rowCoin(steps: readonly CoinStep[], step: CoinStep, w: number, h: number): number {
  const all = steps.filter((s) => !s.rest === !step.rest && (s.as === "rows" || (s.as === "bands" && w < 560)));
  for (let d = BIGGEST; d > 4; d--) if (all.every((s) => rowsOf(s, w, h, d))) return d;
  return 4;
}

/** Where every coin and label goes in a box this big. Pure, so it can be tested and drawn without a browser. */
export function plan(step: CoinStep, w: number, h: number, coin = rowCoin([step], step, w, h)): Plan {
  const spots: Spot[] = [], tags: Tag[] = [], narrow = w < 560;
  const put = (coin: number, x: number, y: number, d: number) => { spots[coin] = [x, y, d * 0.46]; };

  const as = step.as === "bands" && narrow ? "rows" : step.as; // no room for names beside the square
  if (as === "block" || as === "bands") {
    const d = Math.min(h, as === "bands" ? w - 210 : w) / 10, left = narrow ? (w - d * 10) / 2 : 0;
    let n = 0;
    for (const group of step.groups) {
      const middle = (n + group.coins.length / 2) / 10;
      for (const c of group.coins) { put(c, left + (n % 10 + 0.5) * d, (Math.floor(n / 10) + 0.5) * d, d); n++; }
      if (as === "bands") tags.push({ group, x: d * 10 + 20, y: middle * d - 20, w: w - d * 10 - 20, h: 40, as: "pile" });
    }
  } else if (as === "rows") {
    const d = coin, fit = rowsOf(step, w, h, d) ?? rowsOf(step, w, Infinity, d)!, { name, gap, lines, rest } = fit, row = Math.min(fit.row, h);
    step.groups.forEach((group, i) => {
      const y = (i + 0.5) * row;
      group.coins.forEach((c, j) => put(c, name + gap + (Math.floor(j / lines) + 0.5) * d, y + (j % lines - (lines - 1) / 2) * d, d));
      tags.push({ group, x: 0, y: y - row / 2, w: name, h: row, as: "row" });
    });
    if (step.rest && rest) {
      const top = Math.max(step.groups.length * row + rest.gap, h - rest.title - rest.high);
      tags.push({ group: step.rest, x: 0, y: top, w, h: rest.title, as: "rest" });
      step.rest.coins.forEach((c, i) => put(c, (i % rest.across + 0.5) * d, top + rest.title + (Math.floor(i / rest.across) + 0.5) * d, d));
    }
  } else {
    const across = 3, cell = w / across, title = narrow ? 32 : 48, gap = narrow ? 8 : 24;
    const shelves = range(0, Math.ceil(step.groups.length / across) - 1).map((i) => step.groups.slice(i * across, (i + 1) * across));
    const tall = (cols: number) => shelves.map((s) => Math.ceil(Math.max(...s.map((g) => g.coins.length)) / cols));
    const size = (cols: number) => Math.min((cell - gap) / cols, (h - shelves.length * title - (shelves.length - 1) * gap) / tall(cols).reduce((a, b) => a + b, 0), BIGGEST);
    const cols = best(range(3, 14), size), d = size(cols), deep = tall(cols);
    let y = 0;
    shelves.forEach((shelf, s) => {
      shelf.forEach((group, i) => {
        tags.push({ group, x: i * cell, y, w: cell - gap, h: title, as: "pile" });
        group.coins.forEach((c, j) => put(c, i * cell + (j % cols + 0.5) * d, y + title + (Math.floor(j / cols) + 0.5) * d, d));
      });
      y += title + deep[s]! * d + gap;
    });
  }
  return { spots, tags };
}

const px = (v: number) => Math.round(v * 100) / 100;

export function CoinField({ steps, bind }: CoinFieldProps) {
  const [shared] = useShared<number>(`${bind}.step`, { initial: 0 });
  const at = Math.min(steps.length - 1, Math.max(0, shared ?? 0)), step = steps[at]!;
  const box = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState<typeof SERVER | null>(null);
  // coins glide when the step changes, and jump when the box does: a window being resized shouldn't stir them
  const [last, setLast] = useState({ at, size, glide: false });
  if (last.at !== at || last.size !== size) setLast({ at, size, glide: last.size === size });

  useLayoutEffect(() => {
    const el = box.current;
    if (!el) return;
    const measure = () => {
      const w = Math.floor(el.clientWidth), h = Math.floor(el.clientHeight);
      if (w > 0 && h > 0) setSize((was) => (was && was.w === w && was.h === h ? was : { w, h }));
    };
    measure();
    const watch = new ResizeObserver(measure);
    watch.observe(el);
    return () => watch.disconnect();
  }, []);

  const { w, h } = size ?? SERVER, narrow = w < 560;
  const coin = useMemo(() => rowCoin(steps, step, w, h), [steps, step, w, h]);
  const { spots, tags } = plan(step, w, h, coin);
  const dim = (label: string) => (step.lit && !step.lit.includes(label) ? "" : undefined);
  const back = useMemo(() => new Set(step.groups.filter((g) => step.lit && !step.lit.includes(g.label)).flatMap((g) => g.coins)), [step]);
  const said = [...step.groups, ...(step.rest ? [step.rest] : [])].filter((g) => g.label).map((g) => `${g.label} ${g.value}`).join(", ");
  return (
    <figure className="story-coins-figure" data-narrow={narrow ? "" : undefined}>
      <figcaption>{step.figure && <strong>{step.figure}</strong>}<span>{step.caption}</span></figcaption>
      <div ref={box} className="story-coins-field">
        <svg viewBox={`0 0 ${w} ${h}`} role="img" aria-label={`${step.figure ? `${step.figure} ` : ""}${step.caption}. ${said}`} data-glide={last.glide ? "" : undefined}>
          {spots.map(([x, y, r], i) => <circle key={i} r={1} data-quiet={step.slots[i]! < 0 ? "" : undefined} data-dim={back.has(i) ? "" : undefined} style={{ "--i": i, transform: `translate(${px(x)}px, ${px(y)}px) scale(${px(r)})`, fill: step.slots[i]! < 0 ? undefined : fill(step.slots[i]!) } as CSSProperties} />)}
        </svg>
        {/* text needs the real box: before the first measurement only the first step, which has none, is ever drawn */}
        {size && <div key={at} className="story-coins-tags" aria-hidden="true">{tags.map((t) => t.group.label && <p key={t.group.label} data-as={t.as} data-dim={t.as === "rest" ? undefined : dim(t.group.label)} style={{ left: px(t.x), top: px(t.y), width: px(t.w), height: px(t.h) }}><b>{narrow ? t.group.short ?? t.group.label : t.group.label}</b><span>{t.group.value}</span></p>)}</div>}
      </div>
      <div className="story-coins-foot">
        {step.note && <span>{step.note}</span>}
        {step.key?.map((k) => <span key={k.label} className="ub-legend-item"><i className="ub-swatch" data-shape="dot" style={{ "--swatch": fill(k.slot) } as CSSProperties} />{k.label}</span>)}
      </div>
    </figure>
  );
}
