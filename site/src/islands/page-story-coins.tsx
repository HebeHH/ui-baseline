// A hundred coins that sort themselves. It is handed steps as data and reads which one from shared state,
// so it knows nothing about budgets or about scrolling: a slider bound to the same name would drive it too.
import "ui-baseline/css/legend.css";
import "ui-baseline/css/card.css";
import { useLayoutEffect, useMemo, useRef, useState, type CSSProperties } from "react";
import { declutter, textWidth, wrap } from "ui-baseline/charts/geometry";
import { fill } from "ui-baseline/lib/chart-theme";
import { useShared } from "ui-baseline/state";

export interface CoinGroup { label: string; /** For narrow screens. */ short?: string; value: string; /** Which coins, by index. */ coins: number[] }
export interface CoinStep {
  /**
   * block     all of them in a square
   * bands     the same square, with each group named beside its rows
   * rows      a line of coins per group, in two or three columns where the box is wide and low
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
interface Tag { group: CoinGroup; /** The name, or the short one where the whole wouldn't fit. */ text: string; x: number; y: number; w: number; h: number; /** line: name and amount on one line, beside a band. */ as: "row" | "pile" | "line" | "rest"; /** The amount under the name (true), or left out (null). */ stacked?: boolean | null }
export interface Plan { spots: Spot[]; tags: Tag[] }
const SERVER = { w: 860, h: 660 };
const BIGGEST = 64; // past this a coin stops looking like one of a hundred
const range = (a: number, b: number) => Array.from({ length: b - a + 1 }, (_, i) => a + i);
/** The option with the biggest coin. */
const best = (options: number[], size: (n: number) => number) => options.reduce((a, b) => (size(b) > size(a) + 0.01 ? b : a));

/** How the rows of a step are drawn. */
export interface RowSet { /** Across a coin. */ d: number; cols: number; /** The amount: beside the name, under it, or nowhere. */ amount: "beside" | "under" | "none" }
const shortName = (g: CoinGroup) => g.short ?? g.label;
/** Text size in the field, --text-xs or --text-sm, its line height (--leading-snug), and the space between a name and its amount. */
const sizeAt = (w: number) => (w < 560 ? 12 : 13), LEADING = 1.25, APART = 12;
/** How many px a name and its amount take in a tag, down. The same sum the browser does, with widths on the safe side. */
export function tagHeight(t: Pick<Tag, "text" | "group" | "w" | "as" | "stacked">, size: number): number {
  const beside = t.stacked === undefined && t.as !== "pile", under = t.stacked === true || t.as === "pile";
  const lines = wrap(t.text, t.w - (beside ? textWidth(t.group.value, { size, face: "data" }) + APART : 0), 9, { size, bold: true })?.length ?? 9;
  return (lines + Number(under)) * size * LEADING;
}
/** The whole name where the tag has the lines for it, else the short one. */
const named = (t: Omit<Tag, "text">, size: number, short: boolean): Tag => {
  const whole = { ...t, text: t.group.label };
  return short || tagHeight(whole, size) > t.h + 1 ? { ...t, text: shortName(t.group) } : whole;
};

/** Everything about a step's rows drawn as `set` says, or null when they don't fit the box. */
function rowsOf(step: CoinStep, w: number, h: number, { d, cols, amount }: RowSet) {
  const narrow = w < 560, n = Math.ceil(step.groups.length / cols), between = cols > 1 ? 14 : 0, wide = (w - between * (cols - 1)) / cols;
  const size = sizeAt(w);
  const names = Math.max(...step.groups.map((g) => textWidth(shortName(g), { size, bold: true }))), amounts = Math.max(...step.groups.map((g) => textWidth(g.value, { size, face: "data" })));
  // one column has room to spare, but never less than the short names need on one line; in two or three the names take what they need, so the coins get the rest
  const name = Math.ceil(cols === 1 ? Math.max(narrow ? w * 0.46 : Math.min(300, w * 0.38), names + APART + amounts) : amount === "none" ? names : amount === "under" ? Math.max(names, amounts) : names + APART + amounts);
  const gap = narrow || cols > 1 ? 8 : 16, across = Math.floor((wide - name - gap) / d), most = Math.max(...step.groups.map((g) => g.coins.length));
  if (across < 1) return null;
  const lines = Math.ceil(most / across), text = amount === "under" ? size * 2.2 : narrow ? 15 : 20;
  const over = Math.floor(w / d), title = narrow ? 22 : 30;
  const rest = step.rest ? { across: over, title, gap: narrow ? 6 : 16, high: Math.ceil(step.rest.coins.length / over) * d } : null;
  const under = rest ? rest.title + rest.gap + rest.high : 0, least = Math.max(text, lines * d * 1.12);
  if (n * least + under > h) return null;
  // rows open up when there is room, but not so far that they stop reading as a list. Above a rest block, which stands
  // at the bottom, they share all the space there is
  return { n, name, gap, wide, between, lines, rest, row: rest ? (h - under) / n : Math.min(h / n, lines * d * 1.12 + (narrow ? 10 : 28)) };
}
const PLAIN: Omit<RowSet, "d"> = { cols: 1, amount: "beside" };
const WAYS: Omit<RowSet, "d">[] = [{ cols: 2, amount: "beside" }, { cols: 2, amount: "under" }, { cols: 3, amount: "under" }, { cols: 2, amount: "none" }, { cols: 3, amount: "none" }];
/** Smaller than this, coins in a row can't be told apart at a glance. */
const LEAST = 9;
/**
 * The biggest coin that fits every step made of rows. The steps that look inside one group and leave the rest under it
 * have fewer rows, and one bigger size of their own. A low, wide box (a phone held sideways) can't take that many rows
 * under each other. There each step is drawn for itself, in columns if it needs them: the first way that gives coins
 * worth looking at, or else the biggest.
 */
export function rowSet(steps: readonly CoinStep[], step: CoinStep, w: number, h: number): RowSet {
  const biggest = (some: readonly CoinStep[], way: Omit<RowSet, "d">): RowSet => { let d = BIGGEST; while (d > 0 && !some.every((s) => rowsOf(s, w, h, { ...way, d }))) d--; return { ...way, d }; };
  const one = biggest(steps.filter((s) => !s.rest === !step.rest && (s.as === "rows" || (s.as === "bands" && w < 560))), PLAIN);
  if (one.d >= LEAST || w < h * 1.3) return one;
  const ways = [PLAIN, ...WAYS].map((way) => biggest([step], way));
  return ways.find((o) => o.d >= LEAST) ?? ways.reduce((a, b) => (b.d > a.d ? b : a));
}

/** A box too small for any names: only the coins, group after group, filling it. Nothing is ever drawn outside. */
function pour(step: CoinStep, w: number, h: number): Plan {
  const across = best(range(1, 100), (n) => Math.min(w / n, h / Math.ceil(100 / n))), d = Math.min(w / across, h / Math.ceil(100 / across)), spots: Spot[] = [];
  [...step.groups, ...(step.rest ? [step.rest] : [])].flatMap((g) => g.coins).forEach((c, i) => { spots[c] = [(i % across + 0.5) * d, (Math.floor(i / across) + 0.5) * d, d * 0.46]; });
  return { spots, tags: [] };
}

/** Where every coin and label goes in a box this big. Pure, so it can be tested and drawn without a browser. */
export function plan(step: CoinStep, w: number, h: number, set = rowSet([step], step, w, h)): Plan {
  const spots: Spot[] = [], tags: Tag[] = [], narrow = w < 560;
  const put = (coin: number, x: number, y: number, d: number) => { spots[coin] = [x, y, d * 0.46]; };

  const size = sizeAt(w), tag = (t: Omit<Tag, "text">) => tags.push(named(t, size, narrow || set.cols > 1 && t.as === "row"));

  const as = step.as === "bands" && narrow ? "rows" : step.as; // no room for names beside the square
  if (as === "block" || as === "bands") {
    // ten to a row, or twenty where the box is that much wider than it is high: a square would leave half of it empty
    const per = as === "block" && w >= h * 1.7 ? 20 : 10, d = Math.min(h / (100 / per), (as === "bands" ? w - 210 : w) / per), left = narrow ? (w - d * per) / 2 : 0, down = per === 20 ? (h - d * 5) / 2 : 0;
    // names beside the bands: the amount under each, or on its line where the bands are lower than two lines. Thin bands
    // side by side push each other's names apart
    let n = 0;
    const middles = step.groups.map((g) => { const m = (n + g.coins.length / 2) / 10 * d; n += g.coins.length; return m; });
    n = 0;
    const two = size * LEADING * 2 + 2, one = size * LEADING + 1, under = middles.every((m, i) => !i || m - middles[i - 1]! >= two), high = under ? two : one;
    const names = as === "bands" ? declutter(middles.map((y) => ({ y, h: high, rank: 0 })), 0, h) : [];
    if (names.includes(null)) return pour(step, w, h);
    for (const group of step.groups) {
      for (const c of group.coins) { put(c, left + (n % per + 0.5) * d, down + (Math.floor(n / per) + 0.5) * d, d); n++; }
    }
    step.groups.forEach((group, i) => { if (as === "bands") tag({ group, x: d * 10 + 20, y: names[i]! - high / 2, w: w - d * 10 - 20, h: high, as: under ? "pile" : "line" }); });
  } else if (as === "rows") {
    const { d } = set, fit = rowsOf(step, w, h, set);
    if (!fit) return pour(step, w, h);
    const { n, name, gap, wide, between, lines, rest, row } = fit;
    step.groups.forEach((group, i) => {
      const x = Math.floor(i / n) * (wide + between), y = (i % n + 0.5) * row;
      group.coins.forEach((c, j) => put(c, x + name + gap + (Math.floor(j / lines) + 0.5) * d, y + (j % lines - (lines - 1) / 2) * d, d));
      tag({ group, x, y: y - row / 2, w: name, h: row, as: "row", stacked: set.amount === "under" ? true : set.amount === "none" ? null : undefined });
    });
    if (step.rest && rest) {
      const top = Math.max(n * row + rest.gap, h - rest.title - rest.high);
      tag({ group: step.rest, x: 0, y: top, w, h: rest.title, as: "rest" });
      step.rest.coins.forEach((c, i) => put(c, (i % rest.across + 0.5) * d, top + rest.title + (Math.floor(i / rest.across) + 0.5) * d, d));
    }
  } else {
    const across = 3, cell = w / across, title = narrow ? 32 : 48, gap = narrow ? 8 : 24;
    const shelves = range(0, Math.ceil(step.groups.length / across) - 1).map((i) => step.groups.slice(i * across, (i + 1) * across));
    const tall = (cols: number) => shelves.map((s) => Math.ceil(Math.max(...s.map((g) => g.coins.length)) / cols));
    const size = (cols: number) => Math.min((cell - gap) / cols, (h - shelves.length * title - (shelves.length - 1) * gap) / tall(cols).reduce((a, b) => a + b, 0), BIGGEST);
    const cols = best(range(3, 20), size), d = size(cols), deep = tall(cols);
    if (d < 2) return pour(step, w, h);
    let y = 0;
    shelves.forEach((shelf, s) => {
      shelf.forEach((group, i) => {
        tag({ group, x: i * cell, y, w: cell - gap, h: title, as: "pile" });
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
  const rows = useMemo(() => rowSet(steps, step, w, h), [steps, step, w, h]);
  const { spots, tags } = plan(step, w, h, rows);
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
        {size && <div key={at} className="story-coins-tags" aria-hidden="true">{tags.map((t) => t.group.label && <p key={t.group.label} data-as={t.as} data-stacked={t.stacked ? "" : undefined} data-dim={t.as === "rest" ? undefined : dim(t.group.label)} style={{ left: px(t.x), top: px(t.y), width: px(t.w), height: px(t.h) }}><b>{t.text}</b>{t.stacked !== null && <span>{t.group.value}</span>}</p>)}</div>}
      </div>
      <div className="story-coins-foot">
        {step.note && <span>{step.note}</span>}
        {step.key?.map((k) => <span key={k.label} className="ub-legend-item"><i className="ub-swatch" data-shape="dot" style={{ "--swatch": fill(k.slot) } as CSSProperties} />{k.label}</span>)}
      </div>
    </figure>
  );
}
